# syntax=docker/dockerfile:1
# Self-contained Zoff Desktop release builder, published to
# ghcr.io/zoff-music/vibes-frontend/desktop. It carries every toolchain and
# dependency already resolved so the VM only mounts signing credentials, the
# build cache, and the download volume (see release.sh).

FROM crazymax/osxcross:26.1-r0-ubuntu@sha256:832e027d26eefd7189b9f742d363f629716bc5592e5b1427b11953f903422a64 AS osxcross

FROM ubuntu:24.04@sha256:168a88cc61bdd95c8f871e3903d4e0a525e340c2b28a70dadd6d1503ecc7c391 AS libdmg
ARG LIBDMG_COMMIT=fa1f1561cad074f5bd75811d3914a4d6191679e1
ARG LIBDMG_SHA256=edfd8feffd2a4115405116ab1d96e3f25e00e7be7a334ac1851aff02077844e1
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       ca-certificates curl cmake build-essential libssl-dev zlib1g-dev libbz2-dev \
    && rm -rf /var/lib/apt/lists/*
RUN set -eu; cd /tmp \
    && curl -fsSLo libdmg.tar.gz "https://github.com/mozilla/libdmg-hfsplus/archive/${LIBDMG_COMMIT}.tar.gz" \
    && echo "${LIBDMG_SHA256}  libdmg.tar.gz" | sha256sum -c - \
    && mkdir src && tar -xzf libdmg.tar.gz -C src --strip-components=1 \
    && cmake -S src -B build -DCMAKE_BUILD_TYPE=Release \
    && cmake --build build -j"$(nproc)" \
    && mkdir /out && cp build/dmg/dmg build/hfs/hfsplus /out/ \
    && rm -rf /tmp/libdmg.tar.gz /tmp/src /tmp/build

FROM ubuntu:24.04@sha256:168a88cc61bdd95c8f871e3903d4e0a525e340c2b28a70dadd6d1503ecc7c391

ARG NODE_VERSION=26.12.1
ARG NODE_SHA256=0fd1eb7770598f52a21995edf6ed35fc690400fa437c2386af329519e9143132
ARG PNPM_VERSION=12.18.0
ARG RUSTUP_VERSION=1.29.3
ARG RUSTUP_SHA256=b1c8cb14e30889e7e2999e6b69e62d9e9b9ffc0f4df8180564d306d9680e6c55
ARG RUST_TOOLCHAIN=1.100.1
ARG CARGO_XWIN_VERSION=0.24.2
ARG CARGO_XWIN_SHA256=b17075336a26dbbb11e6ad02c91b198da175f2fab7e252ca60cce532ab61337d
ARG APPLE_CODESIGN_VERSION=0.29.0
ARG APPLE_CODESIGN_SHA256=dbe85cedd8ee4217b64e9a0e4c2aef92ab8bcaaa41f20bde99781ff02e600002
ARG DS_STORE_VERSION=1.3.1
ARG MAC_ALIAS_VERSION=2.2.2
ARG PILLOW_VERSION=11.2.1
ARG DESKTOP_VERSION=0.0.0
ARG REVISION=unknown

LABEL org.opencontainers.image.source=https://github.com/zoff-music/vibes-frontend \
      org.opencontainers.image.version=${DESKTOP_VERSION} \
      org.opencontainers.image.revision=${REVISION}

ENV DEBIAN_FRONTEND=noninteractive \
    RUSTUP_HOME=/opt/rustup \
    CARGO_HOME=/opt/cargo \
    PATH=/opt/cargo/bin:/opt/node/bin:/opt/tools:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       ca-certificates curl file xz-utils build-essential pkg-config patchelf xdg-utils \
       libwebkit2gtk-4.1-dev libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev \
       nsis lld llvm clang unzip libxml2 libbz2-1.0 hfsprogs python3-venv python3-pip \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --uid 10001 --create-home --shell /bin/bash builder

COPY --from=osxcross /osxcross /osxcross
COPY --from=libdmg /out/dmg /out/hfsplus /opt/tools/

RUN set -eu \
    && echo "/osxcross/lib" > /etc/ld.so.conf.d/osxcross.conf \
    && ldconfig \
    && test -x /osxcross/bin/aarch64-apple-darwin25.1-clang \
    && test -x /osxcross/bin/x86_64-apple-darwin25.1-clang \
    && cd /tmp \
    && curl -fsSLo node.tar.gz "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.gz" \
    && echo "${NODE_SHA256}  node.tar.gz" | sha256sum -c - \
    && mkdir /opt/node && tar -xzf node.tar.gz -C /opt/node --strip-components=1 && rm node.tar.gz \
    && npm install --global "pnpm@${PNPM_VERSION}" \
    && curl -fsSLo rustup-init "https://static.rust-lang.org/rustup/archive/${RUSTUP_VERSION}/x86_64-unknown-linux-gnu/rustup-init" \
    && echo "${RUSTUP_SHA256}  rustup-init" | sha256sum -c - \
    && chmod +x rustup-init \
    && ./rustup-init -y --no-modify-path --profile minimal --default-toolchain "${RUST_TOOLCHAIN}" \
       --target x86_64-pc-windows-msvc \
       --target aarch64-apple-darwin \
       --target x86_64-apple-darwin \
    && rm rustup-init \
    && curl -fsSLo xwin.tar.gz "https://github.com/rust-cross/cargo-xwin/releases/download/v${CARGO_XWIN_VERSION}/cargo-xwin-v${CARGO_XWIN_VERSION}.x86_64-unknown-linux-musl.tar.gz" \
    && echo "${CARGO_XWIN_SHA256}  xwin.tar.gz" | sha256sum -c - \
    && tar -xzf xwin.tar.gz -C /opt/tools cargo-xwin && rm xwin.tar.gz \
    && curl -fsSLo apple-codesign.tar.gz "https://github.com/indygreg/apple-platform-rs/releases/download/apple-codesign%2F${APPLE_CODESIGN_VERSION}/apple-codesign-${APPLE_CODESIGN_VERSION}-x86_64-unknown-linux-musl.tar.gz" \
    && echo "${APPLE_CODESIGN_SHA256}  apple-codesign.tar.gz" | sha256sum -c - \
    && tar -xzf apple-codesign.tar.gz --strip-components=1 -C /opt/tools "apple-codesign-${APPLE_CODESIGN_VERSION}-x86_64-unknown-linux-musl/rcodesign" \
    && rm apple-codesign.tar.gz \
    && python3 -m venv /opt/dmgvenv \
    && /opt/dmgvenv/bin/pip install --no-cache-dir \
       "ds-store==${DS_STORE_VERSION}" \
       "mac-alias==${MAC_ALIAS_VERSION}" \
       "Pillow==${PILLOW_VERSION}" \
    && mkdir /workspace \
    && chown -R builder:builder /opt/cargo /opt/rustup /workspace

USER builder
WORKDIR /workspace

# The NSIS plugin Tauri's Windows installer uses, pinned to the URL and SHA-256
# in tauri-bundler 2.13.0 and placed where its bundler looks, so a release never
# downloads it. Update both when @tauri-apps/cli changes.
RUN plugin="$HOME/.cache/tauri/NSIS-plugins/nsis_tauri_utils-0.6.1" \
    && curl -fsSL -o /tmp/nsis_tauri_utils.zip \
       https://github.com/tauri-apps/nsis-tauri-utils/releases/download/nsis_tauri_utils-v0.6.1/nsis_tauri_utils.zip \
    && echo "83aede92017ac290a7f2bd606b01950cab2c0e88093d5f2dc9d2ae83bd94db96  /tmp/nsis_tauri_utils.zip" | sha256sum -c - \
    && mkdir -p "$plugin" \
    && unzip -q /tmp/nsis_tauri_utils.zip -d "$plugin" \
    && echo "fc918620b9b0cf5166bf2d341e961c60a10b27161f668225e6bff41e5371a8b9  $plugin/Plugins/x86-unicode/nsis_tauri_utils.dll" | sha256sum -c - \
    && rm /tmp/nsis_tauri_utils.zip

# Pre-fetch all four bundled Node runtimes (Linux, Windows, macOS arm64 & x64)
# before copying source so code changes reuse this layer from BuildKit cache.
COPY --chown=builder:builder apps/desktop/resources/node-runtime.json apps/desktop/resources/
RUN node --input-type=module <<'JS'
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const pin = JSON.parse(readFileSync('apps/desktop/resources/node-runtime.json', 'utf8'));
const cache = path.resolve('apps/desktop/.cache/node', pin.version);
mkdirSync(cache, { recursive: true });
for (const [filename, expected] of Object.entries(pin.artifacts)) {
  const dest = path.join(cache, path.basename(filename));
  execFileSync(
    'curl',
    ['--fail', '--silent', '--show-error', '--location', '--retry', '3', '--proto', '=https', '--output', dest, `https://nodejs.org/dist/v${pin.version}/${filename}`],
    { stdio: 'inherit' },
  );
  const actual = createHash('sha256').update(readFileSync(dest)).digest('hex');
  if (actual !== expected) throw new Error(`Node runtime checksum mismatch for ${filename}`);
}
JS

# Fetch all Cargo crates into /opt/cargo before copying the full repository.
COPY --chown=builder:builder apps/desktop/src-tauri/Cargo.toml apps/desktop/src-tauri/Cargo.lock apps/desktop/src-tauri/
RUN mkdir -p apps/desktop/src-tauri/src \
    && touch apps/desktop/src-tauri/src/main.rs \
    && cargo fetch --locked --manifest-path apps/desktop/src-tauri/Cargo.toml \
    && rm -rf apps/desktop/src-tauri/src

COPY --chown=builder:builder . .

# JavaScript dependencies and the Platform SSR/client bundle are built here.
RUN --mount=type=cache,id=zoff-pnpm-store,target=/home/builder/.local/share/pnpm/store,uid=10001,gid=10001 \
    pnpm install --frozen-lockfile --filter '@vibes/desktop...' --filter '@vibes/platform...' \
    && pnpm --filter @vibes/platform build

ENV CARGO_NET_OFFLINE=true
ENTRYPOINT ["bash", "/workspace/apps/desktop/release/release.sh"]
