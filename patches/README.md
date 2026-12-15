# Dependency patches

The release audit runs without advisory exceptions. Overrides and compatibility
patches are pinned in `pnpm-workspace.yaml` and the lockfile.

## Remaining security overrides

- `@react-native-tvos/config-tv` still requests `glob` 11. The override selects
  14.0.6 because cancellation is fixed in 14.0.2 and later:
  [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4).
- Expo's fingerprint tooling still requests `minimatch` 10. The override selects
  11.0.10 because globparts amplification is fixed in 11.0.1 and later:
  [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249).

Remove these overrides when the corresponding upstream dependency ranges accept
fixed versions. The WebView patch is a separate platform compatibility fix.

## Native compatibility

Mobile and Android TV use React Native CSS 3, which loads Lightning CSS from
Expo's Metro config. Keep Metro on Lightning CSS 1.30.1 until the compiler
can process Tailwind utilities containing CSS variables on newer versions.
Run the native CSS test in `@vibes/ui` and export both apps when updating it.

React Native Screens 4.31.0 supports instant tab switches on iOS. Each Expo
Router tab in `AppTabs` requests `animation: 'none'` through its native props,
so the app no longer patches the iOS tab controller.

## Retired security workarounds

The November 2026 dependency refresh resolves `node-forge` 1.4.3 through Expo CLI
58.1.20's normal dependency range. Forge's upstream fixes replace the local Expo
signing implementation, so its patch, dependency removals and injected
`@peculiar/x509`/`reflect-metadata` dependencies are removed together. See the
[Forge changelog](https://github.com/digitalbazaar/forge/blob/v1.4.3/CHANGELOG.md)
and [original advisory](https://github.com/advisories/GHSA-86w9-cpqp-85rv).

The `braces` fork is also removed: its
[advisory was withdrawn](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)
on October 23, 2026 as not practically exploitable. This is an advisory withdrawal,
not a claim that upstream added the fork's depth guard.
