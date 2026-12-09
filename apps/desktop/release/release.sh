#!/usr/bin/env bash
# Builds, signs and publishes one Zoff Desktop version. Runs inside the release
# builder image (apps/desktop/release/Dockerfile); every dependency is already
# in the image. The runner supplies only:
#   ZOFF_RELEASE_OUTPUT  mounted download volume (served at ZOFF_PUBLIC_URL)
#   ZOFF_PUBLIC_URL      public URL of that volume
#   ZOFF_RELEASE_SECRETS directory of credential files (default /run/secrets/zoff):
#     TAURI_SIGNING_PRIVATE_KEY, TAURI_SIGNING_PRIVATE_KEY_PASSWORD (required)
# The macOS disk images and app bundles were built on macOS (release.yaml) and are
# shipped as-is; this script signs their updates.
# Published version directories are immutable; latest.json is replaced last.
set -euo pipefail

output=${ZOFF_RELEASE_OUTPUT:?Set ZOFF_RELEASE_OUTPUT}
public_url=${ZOFF_PUBLIC_URL:?Set ZOFF_PUBLIC_URL}
secrets=${ZOFF_RELEASE_SECRETS:-/run/secrets/zoff}
desktop=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
version=$(node -p "require('$desktop/src-tauri/tauri.conf.json').version")
release="v$version"
downloads=(Zoff-macOS-Apple-Silicon.dmg Zoff-macOS-Intel.dmg Zoff-Windows-x64.exe Zoff-Linux-x64.AppImage)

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
for key in TAURI_SIGNING_PRIVATE_KEY TAURI_SIGNING_PRIVATE_KEY_PASSWORD; do
  secret "$key" || { echo "Missing credential $key" >&2; exit 1; }
done
TAURI_SIGNING_PRIVATE_KEY=$(<"$secrets/TAURI_SIGNING_PRIVATE_KEY")
TAURI_SIGNING_PRIVATE_KEY_PASSWORD=$(<"$secrets/TAURI_SIGNING_PRIVATE_KEY_PASSWORD")
export TAURI_SIGNING_PRIVATE_KEY TAURI_SIGNING_PRIVATE_KEY_PASSWORD

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
out="$work/$release"
mkdir -p "$out"

export CI=true ZOFF_DESKTOP_RELEASE=1 APPIMAGE_EXTRACT_AND_RUN=1 NO_STRIP=true
# Bounded for the shared VM: parallel codegen without a whole-program LTO link.
export CARGO_BUILD_JOBS=${ZOFF_BUILD_JOBS:-2} CARGO_PROFILE_RELEASE_LTO=false CARGO_PROFILE_RELEASE_CODEGEN_UNITS=16
overlay='{"bundle":{"createUpdaterArtifacts":true}}'
cd "$desktop"

single() {
  local matches=($1)
  [ "${#matches[@]}" -eq 1 ] && [ -f "${matches[0]}" ] || { echo "Expected one file for $1" >&2; exit 1; }
  printf '%s' "${matches[0]}"
}

log "Linux x64 AppImage"
pnpm exec tauri build --ci --bundles appimage --config "$overlay"
appimage=$(single "src-tauri/target/release/bundle/appimage/*.AppImage")
cp "$appimage" "$out/Zoff-Linux-x64.AppImage"
cp "$appimage.sig" "$out/Zoff-Linux-x64.AppImage.sig"

log "Windows x64 installer"
ZOFF_NODE_PLATFORM=win32 ZOFF_NODE_ARCH=x64 CARGO_NET_OFFLINE=false \
  pnpm exec tauri build --ci --runner cargo-xwin --target x86_64-pc-windows-msvc --bundles nsis --config "$overlay"
installer=$(single "src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/*-setup.exe")
cp "$installer" "$out/Zoff-Windows-x64.exe"
cp "$installer.sig" "$out/Zoff-Windows-x64.exe.sig"

for pair in aarch64:Apple-Silicon x86_64:Intel; do
  arch=${pair%%:*} name="Zoff-macOS-${pair##*:}"
  log "macOS $arch"
  dir="$work/macos-$arch"
  mkdir "$dir"
  tar -xf "release/macos/macos-$arch.tar" -C "$dir"
  cp "release/macos/$name.dmg" "$out/$name.dmg"
  tar -czf "$out/$name.app.tar.gz" -C "$dir" Zoff.app
  pnpm exec tauri signer sign "$out/$name.app.tar.gz" >/dev/null
done

log "Update feed"
node - "$out" "$version" "$public_url/$release" <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const [out, version, base] = process.argv.slice(2);
const updates = {
  'darwin-aarch64': 'Zoff-macOS-Apple-Silicon.app.tar.gz',
  'darwin-x86_64': 'Zoff-macOS-Intel.app.tar.gz',
  'windows-x86_64': 'Zoff-Windows-x64.exe',
  'linux-x86_64': 'Zoff-Linux-x64.AppImage',
};
const platforms = Object.fromEntries(
  Object.entries(updates).map(([key, file]) => [
    key,
    {
      signature: fs.readFileSync(path.join(out, `${file}.sig`), 'utf8').trim(),
      url: `${base}/${file}`,
    },
  ]),
);
const feed = {
  version,
  notes: `Zoff ${version}`,
  pub_date: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  platforms,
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
