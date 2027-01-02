#!/usr/bin/env bash
# Build the extension independently and publish both apps in one signed release.
set -euo pipefail
cd "$(dirname "$0")/.."
destination=${1:?Supply an empty staging path}
python3 apps/desktop/release/prepare-image.py payload "$destination"
mkdir "$destination/downloads"
downloads=$(cd "$destination/downloads" && pwd)
version=$(node -p "require('./apps/desktop/src-tauri/tauri.conf.json').version")
pnpm --dir apps/raycast bundle --output "$downloads/Zoff-Raycast.rayext"
python3 apps/raycast/release/package-raycast.py "$downloads/Zoff-Raycast.rayext" "$downloads/Zoff-Raycast-Import.zip" "$version"
