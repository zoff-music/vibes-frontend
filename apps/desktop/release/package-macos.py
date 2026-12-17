#!/usr/bin/env python3
"""Assembles, signs, and packages a Zoff macOS .app bundle and styled .dmg on Linux.

Replaces the macOS-only `tauri build --bundles app` + `codesign` + `dmgbuild`
steps so every release artifact is produced in the Linux release builder.
"""

from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
import json
import math
import os
from pathlib import Path
import plistlib
import shutil
import struct
import subprocess
import tempfile

from ds_store import DSStore
from mac_alias import Alias, TargetInfo, VolumeInfo
from PIL import Image, TiffImagePlugin

HFS_EPOCH = datetime(1904, 1, 1, tzinfo=timezone.utc)
BACKGROUND_NAME = ".background.tiff"
VOLUME_ICON_NAME = ".VolumeIcon.icns"

CATEGORY_MAP = {
    "Music": "public.app-category.music",
    "Video": "public.app-category.video",
    "Entertainment": "public.app-category.entertainment",
    "Utilities": "public.app-category.utilities",
}

# Matches apps/desktop/release/dmg/background.png (660x400) and background@2x.png (1320x800).
WINDOW_BOUNDS = "{{200, 160}, {660, 422}}"
ICON_SIZE = 112.0
TEXT_SIZE = 13.0
APP_ICON_LOCATION = (165, 214)
APPLICATIONS_ICON_LOCATION = (495, 214)


def run(cmd: list[str], quiet: bool = False) -> None:
    subprocess.run(
        cmd,
        check=True,
        stdout=subprocess.DEVNULL if quiet else None,
    )


def build_info_plist(
    tauri_conf: dict[str, object], executable_name: str, desktop_dir: Path
) -> bytes:
    product_name = str(tauri_conf["productName"])
    version = str(tauri_conf["version"])
    identifier = str(tauri_conf["identifier"])
    bundle = tauri_conf.get("bundle", {})
    if not isinstance(bundle, dict):
        bundle = {}
    macos = bundle.get("macOS", {})
    if not isinstance(macos, dict):
        macos = {}

    category_raw = str(bundle.get("category", "Music"))
    category = CATEGORY_MAP.get(category_raw, category_raw)
    min_system = str(macos.get("minimumSystemVersion", "13.5"))
    copyright_text = str(bundle.get("copyright", ""))

    plist: dict[str, object] = {
        "CFBundleDevelopmentRegion": "English",
        "CFBundleDisplayName": product_name,
        "CFBundleExecutable": executable_name,
        "CFBundleIconFile": "icon.icns",
        "CFBundleIdentifier": identifier,
        "CFBundleInfoDictionaryVersion": "6.0",
        "CFBundleName": product_name,
        "CFBundlePackageType": "APPL",
        "CFBundleShortVersionString": version,
        "CFBundleVersion": version,
        "CSResourcesFileMapped": True,
        "LSApplicationCategoryType": category,
        "LSMinimumSystemVersion": min_system,
        "LSRequiresCarbon": True,
        "NSHighResolutionCapable": True,
    }
    if copyright_text:
        plist["NSHumanReadableCopyright"] = copyright_text

    # Same merge `tauri build` does: privacy strings such as the Local Network
    # prompt for Chromecast discovery live in src-tauri/Info.plist.
    extra = desktop_dir / "src-tauri/Info.plist"
    if extra.exists():
        plist.update(plistlib.loads(extra.read_bytes()))

    return plistlib.dumps(plist, fmt=plistlib.FMT_XML, sort_keys=True)


def assemble_app(desktop_dir: Path, binary: Path, app_out: Path) -> str:
    tauri_conf = json.loads((desktop_dir / "src-tauri/tauri.conf.json").read_text(encoding="utf-8"))
    executable_name = binary.name

    if app_out.exists():
        shutil.rmtree(app_out)

    contents = app_out / "Contents"
    macos_dir = contents / "MacOS"
    resources_dir = contents / "Resources"
    macos_dir.mkdir(parents=True)
    resources_dir.mkdir(parents=True)

    dst_binary = macos_dir / executable_name
    shutil.copy2(binary, dst_binary)
    if not os.access(dst_binary, os.X_OK):
        raise PermissionError(f"Executable bit missing on {dst_binary}")

    shutil.copy2(desktop_dir / "src-tauri/icons/icon.icns", resources_dir / "icon.icns")
    intents = desktop_dir / "release/macos/intents"
    frameworks = contents / "Frameworks"
    frameworks.mkdir()
    library = frameworks / "libZoffIntents.dylib"
    shutil.copy2(intents / library.name, library)
    library.chmod(0o755)
    shutil.copytree(intents / "Metadata.appintents", resources_dir / "Metadata.appintents")

    (contents / "Info.plist").write_bytes(build_info_plist(tauri_conf, executable_name, desktop_dir))
    return str(tauri_conf["productName"])


def sign_and_notarize(path: Path, rcodesign: str, secrets_dir: Path) -> None:
    # Password and API private key are read from mounted files, never argv.
    # --for-notarization enables hardened runtime and secure timestamping.
    run([
        rcodesign, "sign", "--for-notarization",
        "--p12-file", str(secrets_dir / "APPLE_SIGNING_P12"),
        "--p12-password-file", str(secrets_dir / "APPLE_SIGNING_P12_PASSWORD"),
        str(path),
    ])
    # Wait for Apple's acceptance and attach the ticket before packaging or
    # signing updater archives. Any failure aborts the entire publication.
    run([
        rcodesign, "notary-submit", "--api-key-file",
        str(secrets_dir / "APPLE_NOTARY_API_KEY"), "--staple", str(path),
    ])


def build_hidpi_tiff(bg_1x: Path, bg_2x: Path, tiff_out: Path) -> None:
    with Image.open(bg_1x) as img_1x, Image.open(bg_2x) as img_2x:
        page_1x = img_1x.convert("RGBA")
        page_2x = img_2x.convert("RGBA")
        with TiffImagePlugin.AppendingTiffWriter(str(tiff_out), new=True) as writer:
            page_1x.save(writer, format="TIFF", compression="tiff_lzw", dpi=(72, 72))
            writer.newFrame()
            page_2x.save(writer, format="TIFF", compression="tiff_lzw", dpi=(144, 144))


def directory_size_bytes(path: Path) -> int:
    total = 0
    for root, _, files in os.walk(path, followlinks=False):
        for name in files:
            entry = Path(root) / name
            if entry.is_symlink():
                total += len(os.readlink(entry))
            else:
                total += entry.stat().st_size
    return total


def hfs_timestamp_to_utc(seconds: int) -> datetime:
    return HFS_EPOCH + timedelta(seconds=seconds)


def read_fork_slice(fh, block_size: int, extents: list[tuple[int, int]], offset: int, length: int) -> bytes:
    out = bytearray()
    remaining = length
    cursor = offset
    for start_block, block_count in extents:
        if block_count == 0 or remaining == 0:
            break
        extent_bytes = block_count * block_size
        if cursor >= extent_bytes:
            cursor -= extent_bytes
            continue
        take = min(remaining, extent_bytes - cursor)
        fh.seek(start_block * block_size + cursor)
        out.extend(fh.read(take))
        remaining -= take
        cursor = 0
    if len(out) != length:
        raise ValueError(f"Short read from HFS+ catalog fork: wanted {length}, got {len(out)}")
    return bytes(out)


def read_hfsplus_metadata(image_path: Path, target_name: str) -> tuple[datetime, int, datetime]:
    """Read volume creation date plus target file CNID and creation date from HFS+."""
    with image_path.open("rb") as fh:
        fh.seek(1024)
        header = fh.read(512)

        signature = header[0:2]
        if signature not in (b"H+", b"HX"):
            raise ValueError(f"Unexpected HFS+ volume signature: {signature!r}")

        vol_create_secs = struct.unpack_from(">I", header, 16)[0]
        block_size = struct.unpack_from(">I", header, 40)[0]

        # HFSPlusVolumeHeader.catalogFile begins at byte offset 272 (after 16-byte fork header come 8 extents).
        extents: list[tuple[int, int]] = []
        for idx in range(8):
            start_block, block_count = struct.unpack_from(">II", header, 272 + 16 + idx * 8)
            if block_count > 0:
                extents.append((start_block, block_count))

        # Node 0 is the B-Tree header node. Minimum node size is 512 bytes; header record starts at byte 14.
        node0_head = read_fork_slice(fh, block_size, extents, 0, 512)
        _tree_depth, _root_node, _leaf_records, first_leaf_node, _last_leaf_node, node_size = struct.unpack_from(
            ">HIIIIH", node0_head, 14
        )

        node_num = first_leaf_node
        visited: set[int] = set()
        while node_num != 0:
            if node_num in visited:
                raise ValueError("Cycle detected in HFS+ catalog leaf chain")
            visited.add(node_num)

            node = read_fork_slice(fh, block_size, extents, node_num * node_size, node_size)
            f_link, _b_link, kind, _height, num_records, _reserved = struct.unpack_from(">IIbbHH", node, 0)
            if kind != -1:  # kBTLeafNode == 0xFF == -1 signed
                raise ValueError(f"Expected HFS+ leaf node, got kind={kind}")

            for rec_idx in range(num_records):
                rec_offset = struct.unpack_from(">H", node, node_size - 2 * (rec_idx + 1))[0]
                key_len = struct.unpack_from(">H", node, rec_offset)[0]
                parent_id, name_len = struct.unpack_from(">IH", node, rec_offset + 2)
                if parent_id != 2:
                    continue
                name_bytes = node[rec_offset + 8 : rec_offset + 8 + name_len * 2]
                name = name_bytes.decode("utf-16-be")
                if name != target_name:
                    continue
                data_offset = rec_offset + 2 + key_len
                record_type = struct.unpack_from(">H", node, data_offset)[0]
                if record_type != 0x0002:  # kHFSPlusFileRecord
                    continue
                file_cnid, file_create_secs = struct.unpack_from(">II", node, data_offset + 8)
                return (
                    hfs_timestamp_to_utc(vol_create_secs),
                    file_cnid,
                    hfs_timestamp_to_utc(file_create_secs),
                )

            node_num = f_link

    raise FileNotFoundError(f"Could not find /{target_name} in HFS+ catalog")


def build_ds_store(
    ds_store_path: Path,
    volume_name: str,
    app_name: str,
    volume_created: datetime,
    bg_name: str,
    bg_cnid: int,
    bg_created: datetime,
) -> None:
    volume = VolumeInfo(
        name=volume_name,
        creation_date=volume_created,
        fs_type=b"H+",
        disk_type=0,
        attribute_flags=0,
        fs_id=b"\x00\x00",
        posix_path=f"/Volumes/{volume_name}",
    )
    target = TargetInfo(
        kind=0,
        filename=bg_name,
        folder_cnid=2,
        cnid=bg_cnid,
        creation_date=bg_created,
        creator_code=b"\x00\x00\x00\x00",
        type_code=b"\x00\x00\x00\x00",
        levels_from=-1,
        levels_to=-1,
        folder_name=volume_name,
        carbon_path=f"{volume_name}:{bg_name}".encode("utf-8"),
        posix_path=f"/{bg_name}",
    )
    alias_bytes = Alias(volume=volume, target=target).to_bytes()

    with DSStore.open(str(ds_store_path), "w+") as store:
        store["."]["vSrn"] = ("long", 1)
        store["."]["icvl"] = ("type", b"icnv")
        store["."]["bwsp"] = {
            "ContainerShowSidebar": False,
            "PreviewPaneVisibility": False,
            "ShowPathbar": False,
            "ShowSidebar": False,
            "ShowStatusBar": False,
            "ShowTabView": False,
            "ShowToolbar": False,
            "SidebarWidth": 180,
            "WindowBounds": WINDOW_BOUNDS,
        }
        store["."]["icvp"] = {
            "arrangeBy": "none",
            "backgroundColorBlue": 1.0,
            "backgroundColorGreen": 1.0,
            "backgroundColorRed": 1.0,
            "backgroundImageAlias": alias_bytes,
            "backgroundType": 2,
            "gridOffsetX": 0.0,
            "gridOffsetY": 0.0,
            "gridSpacing": 100.0,
            "iconSize": ICON_SIZE,
            "labelOnBottom": True,
            "scrollPositionX": 0.0,
            "scrollPositionY": 0.0,
            "showIconPreview": False,
            "showItemInfo": False,
            "textSize": TEXT_SIZE,
            "viewOptionsVersion": 1,
        }
        store[app_name]["Iloc"] = APP_ICON_LOCATION
        store["Applications"]["Iloc"] = APPLICATIONS_ICON_LOCATION


def build_dmg(
    desktop_dir: Path,
    app_dir: Path,
    volume_name: str,
    dmg_out: Path,
    mkfs_hfsplus: str,
    hfsplus: str,
    dmg_bin: str,
) -> None:
    dmg_assets = desktop_dir / "release/dmg"
    icon_icns = app_dir / "Contents/Resources/icon.icns"

    with tempfile.TemporaryDirectory(prefix="zoff-dmg-") as tmp:
        tmp_dir = Path(tmp)
        bg_tiff = tmp_dir / BACKGROUND_NAME
        build_hidpi_tiff(dmg_assets / "background.png", dmg_assets / "background@2x.png", bg_tiff)

        payload_bytes = directory_size_bytes(app_dir) + icon_icns.stat().st_size + bg_tiff.stat().st_size
        # Generous HFS+ headroom for catalog, allocation bitmaps, and .DS_Store; UDZO compresses free space away.
        image_mib = max(64, math.ceil((payload_bytes * 1.35 + 32 * 1024 * 1024) / (1024 * 1024)))
        raw_img = tmp_dir / "volume.hfsplus"
        with raw_img.open("wb") as fh:
            fh.truncate(image_mib * 1024 * 1024)

        run([mkfs_hfsplus, "-v", volume_name, str(raw_img)])

        app_name = app_dir.name
        run([hfsplus, str(raw_img), "mkdir", f"/{app_name}"])
        run(
            [
                hfsplus,
                str(raw_img),
                "addall",
                "--special-modes",
                "no",
                "--symlinks",
                "clone_link",
                str(app_dir),
                f"/{app_name}",
            ],
            quiet=True,
        )
        run([hfsplus, str(raw_img), "symlink", "/Applications", "/Applications"])
        run([hfsplus, str(raw_img), "add", str(icon_icns), f"/{VOLUME_ICON_NAME}"])
        run([hfsplus, str(raw_img), "add", str(bg_tiff), f"/{BACKGROUND_NAME}"])
        run([hfsplus, str(raw_img), "attr", "/", "C"])
        run([hfsplus, str(raw_img), "attr", f"/{VOLUME_ICON_NAME}", "V"])
        run([hfsplus, str(raw_img), "attr", f"/{BACKGROUND_NAME}", "V"])

        vol_created, bg_cnid, bg_created = read_hfsplus_metadata(raw_img, BACKGROUND_NAME)
        ds_store_path = tmp_dir / ".DS_Store"
        build_ds_store(
            ds_store_path=ds_store_path,
            volume_name=volume_name,
            app_name=app_name,
            volume_created=vol_created,
            bg_name=BACKGROUND_NAME,
            bg_cnid=bg_cnid,
            bg_created=bg_created,
        )
        run([hfsplus, str(raw_img), "add", str(ds_store_path), "/.DS_Store"])
        run([hfsplus, str(raw_img), "attr", "/.DS_Store", "V"])

        dmg_out.parent.mkdir(parents=True, exist_ok=True)
        if dmg_out.exists():
            dmg_out.unlink()
        run([dmg_bin, "dmg", str(raw_img), str(dmg_out)])


def main() -> None:
    parser = argparse.ArgumentParser(description="Package Zoff macOS .app and .dmg on Linux")
    parser.add_argument("--desktop-dir", type=Path, required=True)
    parser.add_argument("--binary", type=Path, required=True)
    parser.add_argument("--app-out", type=Path, required=True)
    parser.add_argument("--dmg-out", type=Path, required=True)
    parser.add_argument("--secrets-dir", type=Path, required=True)
    parser.add_argument("--rcodesign", default="rcodesign")
    parser.add_argument("--mkfs-hfsplus", default="mkfs.hfsplus")
    parser.add_argument("--hfsplus", default="hfsplus")
    parser.add_argument("--dmg", default="dmg")
    args = parser.parse_args()

    for name in ("APPLE_SIGNING_P12", "APPLE_SIGNING_P12_PASSWORD", "APPLE_NOTARY_API_KEY"):
        credential = args.secrets_dir / name
        if not credential.is_file() or credential.stat().st_size == 0:
            raise ValueError(f"Missing credential {name}")
    volume_name = assemble_app(args.desktop_dir, args.binary, args.app_out)
    sign_and_notarize(args.app_out, args.rcodesign, args.secrets_dir)
    build_dmg(
        desktop_dir=args.desktop_dir,
        app_dir=args.app_out,
        volume_name=volume_name,
        dmg_out=args.dmg_out,
        mkfs_hfsplus=args.mkfs_hfsplus,
        hfsplus=args.hfsplus,
        dmg_bin=args.dmg,
    )
    sign_and_notarize(args.dmg_out, args.rcodesign, args.secrets_dir)


if __name__ == "__main__":
    main()
