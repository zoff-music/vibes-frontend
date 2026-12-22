# Zoff embed

Platform serves `/embed/:roomName` with a dedicated iframe document. Run
`pnpm --filter @vibes/platform dev` and open `http://localhost:3001/embed/ROOM`.
Only the requested room participates in playback. The embed session uses the
`X-Zoff-Embed` header even when a parent suppresses the referrer.

## Appearance

The `theme` query parameter accepts `light`, `dark`, or `auto`. Auto follows
the visitor's color-scheme preference. The root loader sets the theme before
the page renders, using the shared `@vibes/tailwind` palette.

The iframe owns an opaque `bg-theme` canvas. Its compact header uses
`bg-theme-surface`, and queue rows use `bg-theme-surface` whether voting is
enabled or disabled. Do not wrap the whole player in `panel-strong`: its
near-white translucent surface hides the light theme's lavender canvas.

Interactive queue rows use the shared button's `tertiary` variant. Avoid
combining `ghost` with a background utility: `ghost` adds `bg-transparent`,
which can override the intended surface in the generated stylesheet.

Queue rows use `EmbedQueuePlaylistItem` from `@vibes/ui/web`, shared with the
platform homepage preview. Every row shows the vote total, including zero.
Voting adds a tinted vote control and a single instruction in the queue header.

Track details sit below the player. Short landscape embeds such as 560 × 315
put the queue beside the video. At smaller heights, the progress bar and
then the track details collapse to keep the provider's 200 × 200 minimum.
Allow at least 258px in height for a player-only iframe. A narrow embed
with a queue needs more height to show both without scrolling.
Include the shared Tooltip source in the embed stylesheet so its portal keeps
its typography, padding and viewport positioning.

## Scrolling inside an iframe

Keep `html`, `body`, and `#root` at the iframe's full height with hidden
overflow and `overscroll-none`. The queue owns its bounded vertical scroll
area in both the combined and playlist-only layouts. Do not let a playlist-only
wrapper grow with the queue and clip later rows outside the iframe.

Set overscroll behavior inside the document, not just on the host's iframe
element. Keep it on the queue too, so reaching either end does not bounce into
blank space or chain wheel/touch scrolling to the surrounding page. Loading
and error content must use the same height boundary.

Keep the queue and vote badges positioned with `relative`. Absolute screen-reader
labels and exiting queue rows must stay inside their local containing blocks;
otherwise invisible content can extend the document's scroll height beyond the
iframe even when its visible ancestors use `overflow-hidden`.

Browser engines can still forward gestures across iframe scroll boundaries,
especially when the content does not overflow. The document-scoped
`useEmbedScrollContainment` hook prevents wheel and single-touch drag defaults
only when a `data-embed-scroll` area cannot scroll further in that direction.
It leaves normal queue scrolling, pinch zoom, and events within provider iframes alone.
Mark any additional internally scrollable area with `data-embed-scroll`.

Verify short and long queues in narrow and wide iframes: the queue must reach
its last song while the embed document and host page remain stationary when
scrolling over it. Scrolling outside the iframe should still work normally.

## Options and verification

Boolean query parameters `player`, `playlist`, `skip`, and `vote` control the
visible content and actions. Room permissions still apply.

Playback waits for a visitor interaction by default. Only `autoplay=true`
opts into unmuted playback on load; omitted, false, or unrecognized values keep
autoplay off. The option has no effect when `player=false`. Autoplay changes
only this embed's local playback, never the room's shared playback state.

Keep `allow="autoplay; encrypted-media"` on the host iframe. The host must permit
autoplay in its Permissions Policy too. Browser policies can still block
audible autoplay: request sound through the official provider SDK, then show
the click-to-play overlay when playback is blocked. Never silently fall back
to muted autoplay or mark an automatic attempt as a visitor gesture.

Show a lightweight poster until the visitor chooses Play or the iframe opts
into autoplay. Only then load Media Session and the official players. Prepare
both enabled providers at that point so switching providers retains autoplay
readiness. A slow-start fallback must not cancel
the original playback request. Both the overlay and header Play control must
unlock playback when the visitor clicks them.

Check light, dark, and automatic themes with player and playlist together,
player only, playlist only, and voting disabled. Queue rows should retain
their surface and geometry when voting is disabled. Keep the official provider
player's own canvas and controls unchanged.

Before publishing, run `pnpm lint`, `pnpm typecheck`,
`pnpm --filter @vibes/platform build` and `pnpm --filter @vibes/platform test`.

## Loading and compilation

The embed uses local fallback fonts and small, visible queue thumbnails.
The document includes the next eight tracks and the full queue count. Scroll
to load more. The room stream requests change notifications and omits member
profiles. Bursts of activity refresh the opened range once the page is visible.
An idle iframe waits until it is visible before opening the stream. Once
playback starts it stays connected in the background. Player-only embeds
skip the queue and its events. Playlist-only embeds skip provider discovery
and playback.

Preact renders app components and shared DOM controls, retaining existing
manual memoization without React Compiler. HTML and early response hints
use Platform assets, including when `EMBED_BASE_PATH` changes.
Vite produces safely minified JavaScript plus Brotli/gzip sidecars; the shared
server negotiates these while preserving MIME types and immutable caching.

Queue and playback updates keep their local animations. The embed stylesheet
imports the shared theme and an explicit list of controls. Add new UI sources
to `src/root/embed.css` when extending the embed. Keep the button style helper
and lazy provider players in that list.
