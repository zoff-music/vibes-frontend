# syntax=docker/dockerfile:1
# BuildKit can append this layer without pulling the compiler image.
ARG TOOLCHAIN=scratch
FROM ${TOOLCHAIN}
COPY --link=true --chown=10001:10001 . /workspace/
USER 10001:10001
ENTRYPOINT ["bash", "/workspace/apps/desktop/release/release.sh"]
