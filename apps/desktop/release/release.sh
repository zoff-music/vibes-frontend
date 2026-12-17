#!/usr/bin/env bash
# Builds, signs and publishes one Zoff Desktop version for Linux, Windows and
# macOS (Apple Silicon and Intel). Runs inside the Linux release builder image
# (apps/desktop/release/Dockerfile); every toolchain and crate is already in the
# image. The runner supplies only:
#   ZOFF_RELEASE_OUTPUT  mounted download volume (served at ZOFF_PUBLIC_URL)
#   ZOFF_PUBLIC_URL      public URL of that volume
#   ZOFF_RELEASE_SECRETS directory of credential files (default /run/secrets/zoff):
#     TAURI_SIGNING_PRIVATE_KEY, TAURI_SIGNING_PRIVATE_KEY_PASSWORD (required)
#     APPLE_SIGNING_P12, APPLE_SIGNING_P12_PASSWORD, APPLE_NOTARY_API_KEY (required)
#   ZOFF_BUILD_CACHE     optional persistent volume for Cargo, cargo-xwin and Swift outputs
# Published version directories are immutable; latest.json is replaced last.
set -euo pipefail

output=${ZOFF_RELEASE_OUTPUT:?Set ZOFF_RELEASE_OUTPUT}
public_url=${ZOFF_PUBLIC_URL:?Set ZOFF_PUBLIC_URL}
secrets=${ZOFF_RELEASE_SECRETS:-/run/secrets/zoff}
desktop=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
version=$(node -p "require('$desktop/src-tauri/tauri.conf.json').version")
release="v$version"
# What's New in the app comes from this version's CHANGELOG.md entry; a
# release without one stops here, before anything is built.
release_notes=$(node "$desktop/src/releaseNotes.ts" "$version")
downloads=(Zoff-macOS-Apple-Silicon.dmg Zoff-macOS-Intel.dmg Zoff-Windows-x64.exe Zoff-Linux-x64.AppImage Zoff-Raycast.rayext Zoff-Raycast-Import.zip)

log() { printf '\n==> %s\n' "$*"; }

published_version() {
  [ -f "$output/latest.json" ] && node -p "require('$output/latest.json').version" || echo none
}

newer() {
  node -e '
    const p = (v) => v.split(".").map(Number);
    const [a, b] = [p(process.argv[1]), p(process.argv[2])];
    const difference = a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    process.exit(difference > 0 ? 0 : 1);
  ' "$1" "$2"
}

link_release() {
  for name in "${downloads[@]}"; do
    test -s "$output/$release/$name" || { echo "Missing release file $name" >&2; exit 1; }
  done
  for name in "${downloads[@]}"; do
    ln -sfn "$release/$name" "$output/.$name.next"
    mv -Tf "$output/.$name.next" "$output/$name"
  done
  cp "$output/$release/latest.json" "$output/.latest.json.next"
  mv -f "$output/.latest.json.next" "$output/latest.json"
  log "Zoff Desktop $version is live at $public_url"
}

current=$(published_version)
if [ "$current" != none ] && ! newer "$version" "$current"; then
  log "Desktop $version is not newer than published $current; nothing to do"
  exit 0
fi
if [ -d "$output/$release" ]; then
  # A previous run verified and moved this version but stopped before linking.
  (cd "$output/$release" && sha256sum --quiet -c SHA256SUMS)
  link_release
  exit 0
fi

secret() { [ -s "$secrets/$1" ]; }
for key in TAURI_SIGNING_PRIVATE_KEY TAURI_SIGNING_PRIVATE_KEY_PASSWORD APPLE_SIGNING_P12 APPLE_SIGNING_P12_PASSWORD APPLE_NOTARY_API_KEY; do
  secret "$key" || { echo "Missing credential $key" >&2; exit 1; }
done
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
out="$work/$release"
mkdir -p "$out"

if [ -n "${ZOFF_BUILD_CACHE:-}" ]; then
  mkdir -p "$ZOFF_BUILD_CACHE/target" "$ZOFF_BUILD_CACHE/xwin"
  export CARGO_TARGET_DIR="$ZOFF_BUILD_CACHE/target"
  export XWIN_CACHE_DIR="$ZOFF_BUILD_CACHE/xwin"
fi
target_dir="${CARGO_TARGET_DIR:-$desktop/src-tauri/target}"

export CI=true ZOFF_DESKTOP_RELEASE=1 APPIMAGE_EXTRACT_AND_RUN=1 NO_STRIP=true
# Bounded for the shared VM: parallel codegen without a whole-program LTO link.
export CARGO_BUILD_JOBS=${ZOFF_BUILD_JOBS:-2} CARGO_PROFILE_RELEASE_LTO=false CARGO_PROFILE_RELEASE_CODEGEN_UNITS=16
# The tested desktop UI is already in dist. Disable Tauri's local development
# hook on every target so none of them rebuilds or replaces those files.
shell_config='{"build":{"beforeBuildCommand":null}}'
overlay='{"build":{"beforeBuildCommand":null},"bundle":{"createUpdaterArtifacts":true}}'
cd "$desktop"
for asset in native.rs bridge.js tray.js frontend/index.html frontend/tray.html; do
  test -s "dist/$asset" || { echo "Missing tested desktop asset $asset" >&2; exit 1; }
done

log "Raycast extension"
pnpm --dir ../raycast bundle --output "$out/Zoff-Raycast.rayext"
unzip -tq "$out/Zoff-Raycast.rayext"
python3 release/package-raycast.py "$out/Zoff-Raycast.rayext" "$out/Zoff-Raycast-Import.zip" "$version"
unzip -tq "$out/Zoff-Raycast-Import.zip"

TAURI_SIGNING_PRIVATE_KEY=$(<"$secrets/TAURI_SIGNING_PRIVATE_KEY")
TAURI_SIGNING_PRIVATE_KEY_PASSWORD=$(<"$secrets/TAURI_SIGNING_PRIVATE_KEY_PASSWORD")
export TAURI_SIGNING_PRIVATE_KEY TAURI_SIGNING_PRIVATE_KEY_PASSWORD
pnpm exec tauri signer sign "$out/Zoff-Raycast.rayext" >/dev/null
pnpm exec tauri signer sign "$out/Zoff-Raycast-Import.zip" >/dev/null

# Prune previous bundle outputs so single() never matches an older version in a
# shared CARGO_TARGET_DIR, and touch tauri.conf.json so zoff-desktop always
# re-embeds this image's version, config and bridge while reusing cached crates.
rm -rf "$target_dir/release/bundle" "$target_dir/x86_64-pc-windows-msvc/release/bundle"
touch "$desktop/src-tauri/tauri.conf.json"

single() {
  local matches=($1)
  [ "${#matches[@]}" -eq 1 ] && [ -f "${matches[0]}" ] || { echo "Expected one file for $1" >&2; exit 1; }
  printf '%s' "${matches[0]}"
}

build_linux_windows() {
  log "Linux x64 AppImage"
  pnpm exec tauri build --ci --bundles appimage --config "$overlay"
  appimage=$(single "$target_dir/release/bundle/appimage/*.AppImage")
  cp "$appimage" "$out/Zoff-Linux-x64.AppImage"
  cp "$appimage.sig" "$out/Zoff-Linux-x64.AppImage.sig"

  log "Windows x64 installer"
  CARGO_NET_OFFLINE=false \
    pnpm exec tauri build --ci --runner cargo-xwin --target x86_64-pc-windows-msvc --bundles nsis --config "$overlay"
  installer=$(single "$target_dir/x86_64-pc-windows-msvc/release/bundle/nsis/*-setup.exe")
  cp "$installer" "$out/Zoff-Windows-x64.exe"
  cp "$installer.sig" "$out/Zoff-Windows-x64.exe.sig"
}

package_mac() {
  local arch=$1 name="Zoff-macOS-$2" dir="$work/macos-$1"
  mkdir -p "$dir"
  /opt/dmgvenv/bin/python "$desktop/release/package-macos.py" \
    --desktop-dir "$desktop" \
    --binary "$target_dir/$arch-apple-darwin/release/zoff-desktop" \
    --secrets-dir "$secrets" \
    --app-out "$dir/Zoff.app" \
    --dmg-out "$out/$name.dmg"
  tar -czf "$out/$name.app.tar.gz" -C "$dir" Zoff.app
  pnpm exec tauri signer sign "$out/$name.app.tar.gz" >/dev/null
}

# Keep Cargo builds serial on the shared VM. For a Swift cache miss, overlap
# the single Swift compiler with Linux and Windows only if Rust is warm.
log "Spotlight and Shortcuts (Apple Silicon and Intel)"
built_linux_windows=false
if ! bash macos/build-intents.sh --restore-only; then
  if [[ -x $target_dir/release/zoff-desktop && -f $target_dir/x86_64-pc-windows-msvc/release/zoff-desktop.exe ]]; then
    bash macos/build-intents.sh &
    swift_pid=$!
    build_linux_windows
    built_linux_windows=true
    wait "$swift_pid"
  else
    bash macos/build-intents.sh
  fi
fi

# Each archive and DMG has its own workspace. Start notarization as soon as
# its binary exists and join BOTH processes before touching the live feed.
mac_pids=()
mac_targets=(aarch64:Apple-Silicon x86_64:Intel)
for spec in "${mac_targets[@]}"; do
  IFS=: read -r arch label <<<"$spec"
  target="$arch-apple-darwin"
  log "macOS $arch ($label)"
  (
    export PATH="/osxcross/bin:$PATH"
    export MACOSX_DEPLOYMENT_TARGET=13.5
    if [ "$arch" = aarch64 ]; then
      export CC_aarch64_apple_darwin=aarch64-apple-darwin25.1-clang
      export CXX_aarch64_apple_darwin=aarch64-apple-darwin25.1-clang++
      export AR_aarch64_apple_darwin=aarch64-apple-darwin25.1-ar
      export CARGO_TARGET_AARCH64_APPLE_DARWIN_LINKER=aarch64-apple-darwin25.1-clang
    else
      export CC_x86_64_apple_darwin=x86_64-apple-darwin25.1-clang
      export CXX_x86_64_apple_darwin=x86_64-apple-darwin25.1-clang++
      export AR_x86_64_apple_darwin=x86_64-apple-darwin25.1-ar
      export CARGO_TARGET_X86_64_APPLE_DARWIN_LINKER=x86_64-apple-darwin25.1-clang
    fi
    pnpm exec tauri build --ci --no-bundle --target "$target" --config "$shell_config"
  )
  package_mac "$arch" "$label" &
  mac_pids+=("$!")
done
if [[ $built_linux_windows == false ]]; then build_linux_windows; fi
mac_status=0
for pid in "${mac_pids[@]}"; do wait "$pid" || mac_status=1; done
if ((mac_status)); then echo "macOS packaging failed" >&2; exit 1; fi

log "Update feed"
ZOFF_RELEASE_NOTES=$release_notes node - "$out" "$version" "$public_url/$release" <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const [out, version, base] = process.argv.slice(2);
const updates = {
  'darwin-aarch64': 'Zoff-macOS-Apple-Silicon.app.tar.gz',
  'darwin-x86_64': 'Zoff-macOS-Intel.app.tar.gz',
  'windows-x86_64': 'Zoff-Windows-x64.exe',
  'linux-x86_64': 'Zoff-Linux-x64.AppImage',
};
const signedFile = file => ({
  signature: fs.readFileSync(path.join(out, `${file}.sig`), 'utf8').trim(),
  url: `${base}/${file}`,
});
const platforms = Object.fromEntries(Object.entries(updates).map(([key, file]) => [key, signedFile(file)]));
const feed = {
  version,
  notes: process.env.ZOFF_RELEASE_NOTES,
  pub_date: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  platforms,
  extensions: {
    raycast: signedFile('Zoff-Raycast.rayext'),
    raycastImport: signedFile('Zoff-Raycast-Import.zip'),
  },
};
fs.writeFileSync(path.join(out, 'latest.json'), `${JSON.stringify(feed, null, 2)}\n`);
JS
(cd "$out" && sha256sum -- * > SHA256SUMS)

log "Publishing $release"
staging="$output/.staging-$release"
rm -rf "$staging"
cp -r "$out" "$staging"
(cd "$staging" && sha256sum --quiet -c SHA256SUMS)
mv -T "$staging" "$output/$release"
link_release
