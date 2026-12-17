"""Prepare the independent Docker contexts for a toolchain and a desktop patch."""
from argparse import ArgumentParser
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess


ROOT = Path(__file__).resolve().parents[3]
CARGO = "apps/desktop/src-tauri"
PACKAGES = ("apps/desktop", "apps/raycast", "packages/models", "packages/shared", "packages/tailwind")


def copy(name, destination):
    path = destination / name
    path.parent.mkdir(exist_ok=True, parents=True)
    shutil.copyfile(ROOT / name, path)
    return path


def dependencies(destination):
    for name in ("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "apps/desktop/release/Dockerfile"):
        copy(name, destination)
    shutil.copytree(ROOT / "patches", destination / "patches")
    # Package versions are release inputs. Dependency and toolchain changes
    # must still invalidate the digest, including any changed lockfile entry.
    for package in PACKAGES:
        path = copy(f"{package}/package.json", destination)
        if package.startswith("apps/"):
            manifest = json.loads(path.read_text())
            manifest["version"] = "0.0.0"
            path.write_text(json.dumps(manifest, sort_keys=True))
    for name in ("Cargo.toml", "Cargo.lock"):
        path = copy(f"{CARGO}/{name}", destination)
        contents, count = re.subn(r'(name = "zoff-desktop"\r?\nversion = ")[^"]+', r'\g<1>0.0.0', path.read_text())
        if count != 1:
            raise ValueError(f"Expected exactly one zoff-desktop version in {name}")
        path.write_text(contents)

    key = hashlib.sha256()
    for path in sorted(destination.rglob("*")):
        if path.is_file():
            key.update(path.relative_to(destination).as_posix().encode() + b"\0")
            key.update(hashlib.sha256(path.read_bytes()).digest())
    return key.hexdigest()


def payload(destination):
    # Only tracked source and the tested UI belong in the final layer. Never
    # include a local target/, node_modules, developer settings or signing files.
    paths = [
        CARGO, "apps/desktop/CHANGELOG.md", "apps/desktop/macos", "apps/desktop/release",
        "apps/desktop/package.json", "apps/desktop/src/releaseNotes.ts", "apps/raycast/package.json",
        "apps/raycast/src", "apps/raycast/assets", "apps/raycast/tsconfig.json",
        "packages/models/src", "packages/shared/src", "tsconfig.json",
    ]
    names = subprocess.check_output(["git", "ls-files", "-z", "--", *paths], cwd=ROOT)
    for name in names.decode().split("\0"):
        if name:
            copy(name, destination)
    dist = "apps/desktop/dist"
    for file in ("native.rs", "bridge.js", "tray.js"):
        copy(f"{dist}/{file}", destination)
    for page in ("index.html", "tray.html"):
        if not (ROOT / dist / "frontend" / page).stat().st_size:
            raise ValueError(f"Empty desktop page: {page}")
    shutil.copytree(ROOT / dist / "frontend", destination / dist / "frontend")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("context", choices=("dependencies", "payload"))
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    args.destination.mkdir(parents=True)
    if args.context == "dependencies":
        print(dependencies(args.destination))
    else:
        payload(args.destination)
