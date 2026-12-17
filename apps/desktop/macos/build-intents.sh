#!/bin/bash
# Native development uses Xcode. The release VM has a Linux Swift compiler,
# the Darwin SDK in osxcross and LLVM's Mach-O linker.
set -euo pipefail
cd "$(dirname "$0")/.."
source_file="$PWD/macos/ZoffIntents.swift"
output="$PWD/release/macos/intents"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
minimum=13.5
echo '["AppIntent","AppEntity","EntityQuery","EntityStringQuery"]' > "$work/protocols.json"

if [[ $(uname -s) == Linux ]]; then
    # Reuse only unsigned outputs from this source and compiler recipe. The
    # distributor signs fresh copies in each app, never the cached files.
    cache=
    files=(libZoffIntents.dylib Metadata.appintents/extract.actionsdata Metadata.appintents/version.json)
    if [[ -n ${ZOFF_BUILD_CACHE:-} ]]; then
        key=$(sha256sum macos/{ZoffIntents.swift,build-intents.sh,metadata.py,metadata-template.json} release/Dockerfile | sha256sum)
        cache="$ZOFF_BUILD_CACHE/intents/${key%% *}"
        if [[ -s $cache/SHA256SUMS ]] && (cd "$cache" && sha256sum "${files[@]}" | cmp -s - SHA256SUMS); then
            echo 'Reusing verified Spotlight and Shortcuts library and metadata'
            mkdir -p "$output/Metadata.appintents"
            for file in "${files[@]}"; do cp "$cache/$file" "$output/$file"; done
            exit 0
        fi
    fi
    if [[ ${1:-} == --restore-only ]]; then exit 1; fi
    sdk=/osxcross/SDK/MacOSX26.1.sdk
    # osxcross exposes libxml in two include paths. Hide the second module
    # declaration from Swift's Clang importer without modifying the SDK.
    touch "$work/empty"
    cat > "$work/overlay.json" <<EOF
{"version":0,"roots":[{"type":"file","name":"$sdk/usr/include/libxml2/module.modulemap","external-contents":"$work/empty"}]}
EOF
    for arch in arm64 x86_64; do
        /opt/swift/bin/swift-frontend -frontend -c "$source_file" \
            -target "$arch-apple-macosx$minimum" -sdk "$sdk" -target-sdk-version 26.1 \
            -enable-objc-interop -Osize -parse-as-library -module-name Zoff \
            -emit-const-values-path "$work/$arch.swiftconstvalues" \
            -const-gather-protocols-file "$work/protocols.json" \
            -module-cache-path "$work/modules" -vfsoverlay "$work/overlay.json" -o "$work/$arch.o"
        ld64.lld-18 -dylib -arch "$arch" -platform_version macos "$minimum" 26.1 \
            -syslibroot "$sdk" -L"$sdk/usr/lib/swift" -rpath /usr/lib/swift \
            -install_name @rpath/libZoffIntents.dylib "$work/$arch.o" -lSystem -o "$work/$arch.dylib"
    done
    cmp "$work/arm64.swiftconstvalues" "$work/x86_64.swiftconstvalues"
    python3 macos/metadata.py "$work/arm64.swiftconstvalues" "$output/Metadata.appintents"
    /osxcross/bin/lipo -create "$work/arm64.dylib" "$work/x86_64.dylib" -output "$output/libZoffIntents.dylib"
    if [[ -n $cache ]]; then
        mkdir -p "$cache/Metadata.appintents"
        for file in "${files[@]}"; do cp "$output/$file" "$cache/$file"; done
        (cd "$output" && sha256sum "${files[@]}") > "$cache/SHA256SUMS"
    fi
    exit 0
fi

sdk=$(xcrun --sdk macosx --show-sdk-path)
toolchain=$(dirname "$(dirname "$(dirname "$(xcrun --find swiftc)")")")
version=$(xcodebuild -version | awk '/^Build version/{print $3}')
printf '%s\n' "$source_file" > "$work/sources"
printf '%s\n' "$work/Zoff.swiftconstvalues" > "$work/consts"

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
