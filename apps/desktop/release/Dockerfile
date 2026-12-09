# Self-contained Zoff Desktop release builder, published to
# ghcr.io/zoff-music/vibes-frontend/desktop. It carries every toolchain and
# dependency already resolved: the VM only runs it with signing credentials
# mounted and the download volume attached (see release.sh).
FROM ubuntu:24.04@sha256:168a88cc61bdd95c8f871e3903d4e0a525e340c2b28a70dadd6d1503ecc7c391

ARG NODE_VERSION=26.12.1
ARG NODE_SHA256=0fd1eb7770598f52a21995edf6ed35fc690400fa437c2386af329519e9143132
ARG PNPM_VERSION=12.18.0
ARG RUSTUP_VERSION=1.29.3
ARG RUSTUP_SHA256=b1c8cb14e30889e7e2999e6b69e62d9e9b9ffc0f4df8180564d306d9680e6c55
ARG RUST_TOOLCHAIN=1.100.1
ARG CARGO_XWIN_VERSION=0.24.2
ARG CARGO_XWIN_SHA256=b17075336a26dbbb11e6ad02c91b198da175f2fab7e252ca60cce532ab61337d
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
       nsis lld llvm clang \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --uid 10001 --create-home --shell /bin/bash builder

RUN set -eu; cd /tmp \
    && curl -fsSLo node.tar.gz "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.gz" \
    && echo "${NODE_SHA256}  node.tar.gz" | sha256sum -c - \
    && mkdir /opt/node && tar -xzf node.tar.gz -C /opt/node --strip-components=1 && rm node.tar.gz \
    && npm install --global "pnpm@${PNPM_VERSION}" \
    && curl -fsSLo rustup-init "https://static.rust-lang.org/rustup/archive/${RUSTUP_VERSION}/x86_64-unknown-linux-gnu/rustup-init" \
    && echo "${RUSTUP_SHA256}  rustup-init" | sha256sum -c - \
    && chmod +x rustup-init \
    && ./rustup-init -y --no-modify-path --profile minimal --default-toolchain "${RUST_TOOLCHAIN}" --target x86_64-pc-windows-msvc \
    && rm rustup-init \
    && mkdir /opt/tools \
    && curl -fsSLo xwin.tar.gz "https://github.com/rust-cross/cargo-xwin/releases/download/v${CARGO_XWIN_VERSION}/cargo-xwin-v${CARGO_XWIN_VERSION}.x86_64-unknown-linux-musl.tar.gz" \
    && echo "${CARGO_XWIN_SHA256}  xwin.tar.gz" | sha256sum -c - \
    && tar -xzf xwin.tar.gz -C /opt/tools cargo-xwin && rm xwin.tar.gz \
    && mkdir /workspace \
    && chown -R builder:builder /opt/cargo /opt/rustup /workspace

USER builder
WORKDIR /workspace
COPY --chown=builder:builder . .

# JavaScript dependencies, the Platform build, both bundled Node runtimes and
# all Cargo crates are resolved here, at image build time.
RUN pnpm install --frozen-lockfile --filter '@vibes/desktop...' --filter '@vibes/platform...' \
    && pnpm --filter @vibes/platform build \
    && cd apps/desktop \
    && for target in linux:x64 win32:x64; do \
         ZOFF_NODE_PLATFORM="${target%%:*}" ZOFF_NODE_ARCH="${target##*:}" \
         node --input-type=module -e "import { bundleNodeRuntime } from './src/nodeRuntime.ts'; const d = (await import('node:fs')).mkdtempSync('/tmp/rt-'); await bundleNodeRuntime(d);"; \
       done \
    && rm -rf /tmp/rt-* \
    && cargo fetch --locked --manifest-path src-tauri/Cargo.toml \
    && for file in macos-aarch64.tar macos-x86_64.tar Zoff-macOS-Apple-Silicon.dmg Zoff-macOS-Intel.dmg; do test -f "release/macos/$file"; done

ENV CARGO_NET_OFFLINE=true
ENTRYPOINT ["bash", "/workspace/apps/desktop/release/release.sh"]
