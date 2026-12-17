#!/bin/bash
# The Linux cross-linker needs a linked library. Raw Swift objects can reference
# compiler-generated Objective-C stubs and symbols newer than its macOS SDK.
set -euo pipefail
cd "$(dirname "$0")/.."
source_file="$PWD/macos/ZoffIntents.swift"
output="$PWD/release/macos/intents"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
sdk=$(xcrun --sdk macosx --show-sdk-path)
toolchain=$(dirname "$(dirname "$(dirname "$(xcrun --find swiftc)")")")
version=$(xcodebuild -version | awk '/^Build version/{print $3}')
minimum=13.5
printf '%s\n' "$source_file" > "$work/sources"
printf '%s\n' "$work/Zoff.swiftconstvalues" > "$work/consts"
echo '["AppIntent","AppEntity","EntityQuery","EntityStringQuery"]' > "$work/protocols.json"

for arch in x86_64 arm64; do
    target="$arch-apple-macosx$minimum"
    xcrun swiftc -Osize -target "$target" -sdk "$sdk" -module-name Zoff \
        -whole-module-optimization -parse-as-library -emit-library \
        -Xlinker -install_name -Xlinker @rpath/libZoffIntents.dylib \
        -o "$work/$arch.dylib" -emit-const-values-path "$work/Zoff.swiftconstvalues" \
        -Xfrontend -const-gather-protocols-file -Xfrontend "$work/protocols.json" "$source_file"
done

# Xcode 26 also accepts a linked image for metadata extraction. Xcode 27
# only consumes the compiler's constant values.
options=$(xcrun appintentsmetadataprocessor --help 2>&1 || true)
set -- --toolchain-dir "$toolchain" --module-name Zoff --sdk-root "$sdk" \
    --xcode-version "$version" --platform-family macOS --deployment-target "$minimum" \
    --target-triple "$target" --source-file-list "$work/sources" \
    --swift-const-vals-list "$work/consts" --output "$work" --force
if [[ $options == *--binary-file* ]]; then
    set -- "$@" --binary-file "$work/arm64.dylib" --bundle-identifier me.zoff.desktop --compile-time-extraction
fi
xcrun appintentsmetadataprocessor "$@"
metadata="$work/Metadata.appintents"
for action in SearchAndAddInZoff AddLinkToZoff SkipInZoff ZoffItemQuery; do
    grep -q "$action" "$metadata/extract.actionsdata" || { echo "Missing $action metadata" >&2; exit 1; }
done
mkdir -p "$output/Metadata.appintents"
xcrun lipo -create "$work/arm64.dylib" "$work/x86_64.dylib" -output "$output/libZoffIntents.dylib"
cp "$metadata/"* "$output/Metadata.appintents/"
