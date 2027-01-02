# Vibes Cast Receiver

The standalone Chromecast Receiver application for the Vibes ecosystem. It handles synchronized playback of multiple music providers on Google Cast devices.

## Visual preview

![Zoff Cast receiver waiting for playback](./docs/receiver-idle.png)

## 🚀 Getting Started

### Local Development

The receiver runs on port 3003.

```sh
pnpm install
pnpm --filter @vibes/cast dev
```

Open `http://localhost:3003/casting/receiver/` for local development.

### Build and data flow

Vite bundles `src/entry.client.tsx`. The receiver runs in the Cast runtime. The
production server in `server/index.ts` uses `@vibes/serve` to serve the
static bundle and inject runtime configuration.

Preact mounts the Smolter routes on the device. The route’s `clientLoader`
reads room data and its `clientAction` handles mutations. Components use
fetchers and subscribe to live updates through `@vibes/api`.

```sh
pnpm --filter @vibes/cast build
pnpm --filter @vibes/cast preview
pnpm --filter @vibes/cast typecheck
pnpm --filter @vibes/cast lint
pnpm --filter @vibes/cast test
```

## 🛠 Features

- **Multi-Provider Playback**: Support for YouTube (IFrame) and SoundCloud (Widget)
- **Room access** uses a signed Cast token supplied by the sender.
- **Global State**: Synchronizes with the backend via a shared Zustand store (`@vibes/shared`)
- **Premium UI**: Dark-mode primary interface with glassmorphism and smooth animations
- **Data Router**: Loader/action request orchestration with recoverable route errors
- **Hot Module Replacement**: Instant development feedback

## 📡 Communication Protocol

The Cast SDK delivers `roomId` and `castToken` in the media request’s
`customData` or a `joinRoom` message. A `LOAD` request may include
`currentSong` and `positionMs` to start playback while the receiver connects.
The interceptor handles the request and returns `null` to stop Cast from
treating the room as a media URL.

With room credentials, the client loader fetches room details, playlist items,
playback and enabled providers in parallel. The receiver sends the token as a
bearer credential on the [v3 room stream](https://github.com/zoff-music/vibes-backend/blob/main/docs/flows/casting.md).
Official provider players handle playback. The Cast SDK carries player status
back to the sender.

## 🏗 Architecture

### Build Pipeline

1. **CSS Processing**: Tailwind CSS with cascade layers flattened by PostCSS and Vite's `chrome80` CSS target
2. **Legacy Transpilation**: Uses `@vitejs/plugin-legacy` with `chrome >= 80`, legacy chunks, and runtime polyfills
3. **Client Bundle**: Preact app and shared DOM components are bundled before legacy transpilation. Safe multi-pass Terser minification runs without changing browser targets.
4. **Asset Copying**: Public files copied to distribution directory
5. **Compression**: Build-time Brotli quality 11 and gzip level 9 sidecars are served by `@vibes/serve`. Older clients can negotiate gzip or uncompressed assets.

The Latin font subset is preloaded; remaining supported glyphs load through
CSS unicode ranges. Native fonts are not changed. The legacy plugin derives
the CSS target from `chrome >= 80`. Keep that target and the cascade-layer
transform when updating build tooling.
Verify both legacy output and modern output, not only the modern browser preview.

### Environment Configuration

The build system automatically handles environment variables:

```bash
# Default Cast configuration
VITE_CAST_APP_ID=1FAF5D9F
VITE_CAST_RECEIVER_URL=/casting/receiver/

# Custom configuration (optional)
CAST_APP_ID=your-app-id
CAST_RECEIVER_URL=your-receiver-url
FRONTEND_URL=your-frontend-url
```

### Development server

Vite watches the receiver sources and proxies `/api` to
`VITE_API_PROXY_TARGET` (default `https://zoff.me`). Set `CAST_HMR_HOST` when a
receiver connects through an HTTPS tunnel.

## 🧩 Integration

This app is built with:

- **Preact and Smolter** render the receiver on the device.
- **pnpm**: Workspace package manager
- **Tailwind CSS**: Theme-driven styling with legacy browser support
- **Legacy Transpilers**: Retains the configured Chrome 80 compatibility target
- **@vibes/shared**: Shared hooks, stores, and utilities
- **@vibes/models**: Type-safe API schemas and validation

## 🔧 Troubleshooting

### Common Issues

**Preview errors**: Rebuild with `pnpm build`, then run `pnpm preview`.

**Room connection errors** can come from a missing or expired Cast token.
Start a new Cast session and check the receiver’s room and event requests.

**HMR issues** on a remote device usually involve the Vite WebSocket. Check
that the device can reach the configured host and the receiver base path.

## 🐛 Debugging

### Browser console

Set `VITE_DEBUG=true` in the receiver server's runtime environment, restart it,
and reload the receiver to enable browser/player diagnostics and the Cast SDK's
debug level. The same image works with debugging on or off. Without that flag,
the SDK uses its warning level and app-owned debug messages stay silent;
warnings and errors remain visible.

The server injects the boolean into the HTML entry before client scripts run,
including direct `index.html` requests. Hashed assets remain cached, but the
HTML document is not cached so it cannot retain a stale debug setting.

With runtime debugging enabled, `?debug=true` or `customData.debug=true` also
opens the existing on-screen debug panel. Neither can override a disabled
runtime flag. The sender's browser debug setting independently gates received
debug messages; received warning/error messages remain visible.

### Common Issues & Fixes

**Playback Position Resetting**
If you notice the playback position resetting to `0:00` when play/pause is toggled rapidly or during sync updates:

- **Cause**: The receiver receives `updatePlayback` or `syncPlayback` messages where `positionMs` might be 0 (default fallback) or slightly out of sync.
- **Fix**: `useCastMessageHandler` preserves the local playback position when all three conditions hold.
  1. The playlist item ID has not changed (same queue entry).
  2. The incoming message has `positionMs: 0` (or missing).
  3. The local player has already progressed past 1 second (`> 1000ms`).
- **Logic**: This prevents the "restart from beginning" glitch while still allowing legitimate track changes to start from 0.

**Startup Crashes**
The receiver reports startup failures through `console.error` and a visible
error screen. These errors are not hidden by the browser debug flag.
