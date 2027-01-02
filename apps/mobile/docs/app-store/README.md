# Zoff App Store submission packet

This directory is the source of truth for publishing the iOS app. It contains
only public, non-secret material that can be copied from `main` into App Store
Connect.

## Upload assets

Fresh mobile 0.9.0 and TV 0.7.0 captures covering the redesigned library, room
player, search, remote, and settings flows are in the
[release screenshot packet](../../../../docs/releases/native-2026-12/store-screenshots/README.md).
The six-file iPhone and iPad directories below have been updated to match the
0.9.0 release. The six iPhone Duo captures were refreshed from the merged
0.10.0 release source on 2026-12-10, covering library, remote pairing, and
settings on both displays. The Duo runtime encountered a WebKit GPU renderer
failure during playback; unusable room captures are excluded from this set.

- App icon: [`images/app-icon-1024.png`](./images/app-icon-1024.png)
- 6.9-inch iPhone screenshots: [`screenshots/iphone-6.9/`](./screenshots/iphone-6.9/)
- iPhone Duo screenshots (open and closed): [`screenshots/iphone-duo/`](./screenshots/iphone-duo/)
- 13-inch iPad screenshots: [`screenshots/ipad-13/`](./screenshots/ipad-13/)
- Localized metadata: [`metadata/en-US.md`](./metadata/en-US.md)
- EAS metadata: [`metadata/store.config.json`](./metadata/store.config.json)
- App Review notes: [`metadata/app-review.md`](./metadata/app-review.md)
- App Privacy answers: [`metadata/app-privacy.md`](./metadata/app-privacy.md)
- Age rating guidance: [`metadata/age-rating.md`](./metadata/age-rating.md)
- Owner-only values still required: [`metadata/owner-values.md`](./metadata/owner-values.md)
- Final release checklist: [`release-checklist.md`](./release-checklist.md)

## Verified dimensions

| Asset             | Files |  Dimensions | Alpha |
| ----------------- | ----: | ----------: | ----- |
| App icon          |     1 | 1024 × 1024 | No    |
| iPhone 6.9-inch   |     6 | 1320 × 2868 | No    |
| iPad 13-inch      |     6 | 2064 × 2752 | No    |
| iPhone Duo closed |     3 | 1398 × 2034 | No    |
| iPhone Duo open   |     3 | 2853 × 2007 | No    |

Apple accepts one to ten screenshots per device class. Zoff supports iPad, so
the 6.9-inch iPhone and 13-inch iPad sets are included alongside iPhone Duo.
The validation lane checks supported dimensions and the ten-image limit per
device class before any upload. Do not resize,
round, frame, or add transparency to these files before upload.

## Upload order

The Duo set uses filename order (library, remote, settings; closed and open).
The standard iPhone and iPad sets use the numbered order:

1. Join or create a room
2. Player and shared queue
3. Create-room settings
4. Provider search and song addition
5. Remote pairing and controls
6. Room settings

No credentials, room passwords, pairing tokens, or private room names appear in
the included images.

## Automated store sync (Fastlane)

`apps/mobile/fastlane/` syncs App Store Connect (`me.zoff.mobile`) and Google
Play (`me.zoff.mobile`) listing metadata and screenshots directly from the
canonical directories above without duplicating binary images or storing any
credentials in this repository:

- Validate staged iOS + Android metadata & screenshots without uploading:

  ```sh
  pnpm --filter @vibes/mobile store:validate
  ```
- Sync iOS App Store Connect (uses App Store Connect API Key env vars from
  OpenBao in CI, or `APPLE_ID` for interactive local runs):

  ```sh
  pnpm --filter @vibes/mobile store:sync:ios
  ```
- Sync Google Play phone screenshots & listing (uses a Play Developer API
  service account supplied via `GOOGLE_PLAY_JSON_KEY_FILE` or
  `GOOGLE_PLAY_JSON_KEY_DATA` from OpenBao in CI):

  ```sh
  pnpm --filter @vibes/mobile store:sync:android
  ```

In production, the self-hosted store workflow injects credentials from OpenBao
and runs these lanes whenever store screenshots or listing files change in the
published source image. Credentials are never committed to this repository.
