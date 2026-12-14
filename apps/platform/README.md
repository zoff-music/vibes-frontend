# Vibes Platform

The primary web application for the Vibes ecosystem. It serves as the main interface for users to create rooms, manage queues, and control synchronized playback across devices with full server-side rendering support.

## API retries and rate limits

The shared API client configures wiretyped to retry HTTP 502 and 504 responses
at most twice, one second apart. HTTP 429, other client errors, and HTTP 500,
501 and 503 return immediately; 503 can represent an exhausted provider quota.
Existing request-level `retry: 0` overrides remain authoritative. Transport
failures retain wiretyped's bounded retry behavior.

Room and room-discovery loaders preserve backend 429 responses and
`Retry-After` instead of reporting them as 503 outages. Parallel room reads
use the longest returned delay. Failed reads do not automatically reload the
page. Run `pnpm --filter @vibes/api test` to check the actual wiretyped request policy.

Room entry loads one playlist page. Provider warm-up reuses those items and
the current playback item instead of requesting separate YouTube and
SoundCloud queue slices. The live queue snapshot supplies later items;
reconnect revalidation fetches the full queue once.

## Web installation and native apps

The web manifest supports standalone installation with ordinary and maskable
192px/512px icons. Its stable `id`, `start_url` and scope remain `/`, preserving
the identity of existing web installs. On macOS Sonoma or later, Safari's
File > Add to Dock installs the site as a web app; Chromium browsers can offer
their web-app install controls when their engagement requirements are met.

Keep `prefer_related_applications` false so the native-app listings do not
suppress web installation. Both the App Store and Google Play listings remain
in the manifest, and the iOS Smart App Banner and visible store links remain
available. This does not change native app IDs, deep links or store releases.
Playback and room synchronization require a network connection; installation
does not promise offline playback. Do not cache live room/session responses in
a service worker just to enable installation.

## Embed sharing

The room's **Embed player** settings include an **Autoplay** toggle, off by
default. Enabling it adds `autoplay=true` to the embed URL, keeps the iframe's
`allow="autoplay; encrypted-media"` permission, and uses eager loading so the
player can start when the host page loads. Disabling the player also disables
autoplay in the generated code. Existing embeds remain click-to-play.

Autoplay requests sound, not muted playback. Browsers and host-page permissions
can still require a click; keep that limitation visible beside the toggle.

## Room playback

Device settings include **Persistent player**, off by default and saved only
on the current device. When enabled, leaving a room within Platform minimizes
its existing player into a bottom-right frame. The room name and video reopen
the room; Play/Pause, Skip and volume remain usable below the video. X ends
the local session and closes its room streams and provider surfaces.
The compact frame sits at the viewport's bottom-right corner, using the same
edge spacing as the return-to-room reminder. Its video
viewport reserves at least 200 by 200 pixels, excluding borders and controls,
to satisfy YouTube's minimum embedded-player dimensions on supported screens.

The application-level room session owns the mounted view, both prepared
provider players and room SSE. Chat SSE disconnects while minimized and
reconnects when the room is reopened. The queue and chat UI unmount while
minimized, rather than remaining hidden and reacting to every playback update.
Returning mounts the queue without entrance animations for existing items.
Minimizing preserves player DOM ownership;
do not move iframes into a portal or mount a second player.
Room actions always target the retained room's URL. Reconnecting while
minimized refreshes that room through `resources.players`, not the currently
visible page. Entering a different room switches the active room subscription
and playback content in the existing player surface; queue/chat state is
room-scoped. Responses from previous-room player mutations are ignored.
The return-to-room reminder is suppressed while a session is active.

Hardware media keys use the room's Media Session handlers, including the same
Skip action and permissions as the room controls. Chromium uses a silent
looping clip. On Firefox and Zen, two local audio elements share one blob URL.
One stays active while the second refreshes Zoff's eligibility for media keys
after an embedded player becomes audible. Keeping the first element active
prevents routine refreshes from handing the controls back to the iframe.
The combined helper signal peaks below -160 dBFS.

For tracks with a known duration that fits in a WAV file, both Gecko helpers
follow the song's duration and playback position. Zen can display an element's
native timeline even when Zoff has published an explicit Media Session position.
The helpers pause with the room, retry blocked playback on a user gesture, and
release their media resources when the session ends.

Persistence applies to same-document Platform navigation. Reloading, closing
the tab or following a document-level link to another application still ends
the document's players; this is not browser picture-in-picture or background
audio permission. Existing autoplay restrictions and host permissions apply.

Joining a room automatically requests playback with sound through the existing
YouTube and SoundCloud players, following the room's current playback state.
Keep saved volume and mute preferences, local pauses, and paused host rooms
intact. Do not send room-wide play commands just because a listener joins.
If the browser blocks YouTube autoplay, the room keeps its artwork and replaces
the loading status with a play button for the prepared player. Embed autoplay
remains a separate, default-off sharing option.

Prepare both enabled provider players when entering a room, including the
inactive provider. This preparation is required for autoplay across provider
changes and must not be removed as a loading optimization.

Room documents preconnect only to their enabled YouTube and SoundCloud player
origins. These hints render in the document head before the player scripts are
discovered; product pages do not open provider connections. Loading text stays
centered over the reserved player area without adding a bottom row. Hidden
prewarmed players remain mounted but are inert and hidden from assistive
technology. Loading indicators respect reduced motion and expose status text.

Normal room entry does not download the party-screen QR renderer or chat panel
until those views are opened. Chat subscriptions and unread counts stay active
outside the deferred panel. Keep the initial queue visible in server-rendered
HTML, and avoid a persistent full-page blur filter around the player and queue.
Terminal queue rendering and generation progress load only when those views
are needed. Both provider players still prepare immediately.

Room documents and client navigation request the first 12 upcoming playlist
items, excluding the current item, alongside the full upcoming-item count.
Playback metadata remains complete and both providers still prepare immediately.
The first item for each provider is retained separately to warm inactive players
even when that item falls outside the queue preview.
After the SSR data initializes the stores, the existing live connection supplies
the full ordered queue snapshot. Keep the initial count until that snapshot
arrives. Reconnect revalidation still loads the full queue to recover missed
events; an empty live snapshot must not fall back to stale preview rows.

Every loaded queue row stays in the document so the browser's Find in Page
(Ctrl+F / Cmd+F or the mobile browser menu) can locate titles and artists at
any queue position and scroll to their voting controls. CSS `content-visibility:
auto` skips offscreen layout and paint. Each song reserves the same height
before and after its controls mount, so scrolling to the end reaches the final row.
Only rows near the viewport or holding focus mount artwork, links and controls.
Rows keep their song IDs through vote reorders so neighboring songs animate
from their own positions. Browsers
without CSS containment support render the lightweight rows normally. Search includes the full queue once
the live snapshot arrives; the initial server preview still contains 12 items.
Run `pnpm --filter @vibes/ui test` for the 3,500-song desktop and
mobile-width fixture, hydration, native text matching, selection preservation,
scroll-to-match, voting and bounded artwork/control counts. The headless test
uses `window.find` and explicitly reveals its selection; it does not automate
the browser toolbar or a physical mobile browser.

The add-to-queue dialog and its action module preload together on pointer,
keyboard or touch intent. Opening the dialog uses those same module imports.
Chat subscriptions and unread counts remain outside both deferred dialogs.

### Room discovery tabs

The homepage has one room section with Public rooms and Recent rooms selectors.
Both selectors are visible on Music and Watch from the first visit. Both include Music and Watch rooms; local All rooms, Music and Watch filters
let visitors narrow the preview without splitting the site navigation. The full
room browser defaults to both room types and keeps filters in its URL. Without a saved
selection, empty public results select Recent when history exists. Explicit
selections persist in a same-site cookie, including selecting empty public
results. Private and public visits share the same newest-first history, capped
at three entries per room type. Revisiting moves a room first. The bounded history cookie
stores only IDs and names for one year, preserving encoded Unicode room IDs.

The homepage awaits its public-room and recent-summary reads concurrently with
providers before SSR. `GET /api/v3/rooms?from=0&to=5&ids=...` supplies all recent summaries in
one request; the public preview retains its short request cache. Server HTML and
hydration share the selected tab, room names and counts. No mount request,
polling, visibility refresh or subscriptions follow hydration. Switching tabs
refreshes only the selected list through `resources.rooms`; already loaded data
stays visible during that request. Settings navigation retains the snapshot.
The shared room tiles retain their details-row height for unavailable data.

### Return to a room

Device settings include **Auto-rejoin on return**, off by default and saved only
on this browser. On an eligible return visit, enabling it opens the remembered
room after the existing fresh-room lookup instead of showing the reminder.
Changing the preference applies on the next visit; it does not navigate away
from settings. Intentional departures, browser Back, and active persistent
players retain the existing reminder exclusions. Unavailable rooms do not
trigger an automatic redirect.

Opening a room remembers its ID locally. Leaving through in-app navigation or
a same-tab link to another Zoff page clears it. Closing the tab or leaving the
site keeps it for a later homepage visit. Browser Back and same-site document
navigation do not show the reminder. Dismissing it clears the saved ID.

The compact homepage card uses fresh room and playback reads through its
resource client loader, without joining the room or subscribing as a listener.
Its discovered route is `resources.recents` at `/resources/recents`.
It refreshes every 30 seconds while visible and on returning to the tab. Empty
rooms omit the listener count; missing or unavailable rooms hide the card.
The development-only `/?preview=return-to-room` fixture shows the same card
with sample data; add `&listeners=0` to preview the empty-listener variant.
Keep router subscriptions in thin adapters around the memoized homepage and
layout content. Fetcher updates share router context, so polling must not
rerender the homepage, header or footer. Reminder state stays in its own
component; only joining intentionally triggers page navigation.

## Visual preview

### Landing page

![Zoff landing page](./docs/screenshots/frontpage.jpg)

### Active room

![Zoff room with its player and queue](./docs/screenshots/playlist.jpg)

## 🚀 Getting Started

### Local Development

The platform app runs on port 3001 with SSR support.

```sh
pnpm install
pnpm --filter @vibes/platform dev
```

**App URL**: `http://localhost:3001`

### Development Scripts

```bash
# Development with SSR and HMR
pnpm dev

# Production build
pnpm build

# Type checking
pnpm typecheck

# Linting and formatting
pnpm lint

# Testing
pnpm test
```

## 🛠 Features

- **Collaborative Queue**: Real-time voting, reordering, and removal of tracks
- **Smart Search**: Unified search across YouTube and SoundCloud with debouncing and autocomplete
- **Synchronized Playback**: Leveraging Server-Sent Events (SSE) to keep all participants in perfect sync
- **Device Management**: Seamlessly switch playback between your browser and local Chromecast devices
- **Social Integration**: Shareable room links and generated QR codes for easy joining
- **Server-Side Rendering**: Fast initial page loads with intelligent data prefetching

## 🏗 Architecture

### Server-Side Rendering (SSR)

The platform app includes comprehensive SSR support via `server.tsx`:

- **React 19 SSR**: Uses `renderToReadableStream` for streaming HTML responses
- **Smart Data Prefetching**: Automatically fetches room data for `/room/{id}` routes
- **Intelligent Redirects**: Non-existent rooms redirect to create page with pre-filled name
- **Static File Serving**: Handles both development and production asset serving
- **Hot Module Replacement**: WebSocket-based HMR for instant development feedback

### Data Flow

1. **Initial Request**: Server pre-fetches room data if available
2. **SSR Rendering**: React renders with initial data, preventing loading states
3. **Client Hydration**: React takes over with pre-populated stores
4. **Real-time Updates**: SSE maintains synchronization after hydration

The v3 `playlist_item_updated` event inserts missing playlist items or repositions existing items
at the backend-provided index. It also carries manually added items, whose
automatic vote may place them ahead of the unvoted queue. Show the addition
notification only when the item is absent before applying that event, so votes
and replayed updates do not produce duplicate addition notifications.

### Route Handling

- **`/`**: Home page with room creation and joining
- **`/room/create`**: Room creation with optional `?name=` parameter
- **`/room/{id}`**: Room view with server-side room data fetching
- **Non-existent rooms**: Automatic redirect to create page with suggested name

## Missing pages

![Zoff 404 page with the lost track card](./docs/screenshots/not-found.jpg)

Unmatched paths and unknown discovery guides return a real HTTP 404 with
`noindex` metadata. The shared `NotFoundView` keeps the page on brand; the
platform adds a "lost track" card. Nothing loads until the visitor presses
play, which swaps the vinyl for the official YouTube player (privacy-enhanced
`youtube-nocookie.com` embed) and reveals the track. Single-segment room names
keep their existing room creation flow. Other failures retain their retry
screen.

## 🧩 Technical Stack

### Public product pages and search metadata

The homepage and `/rooms/create` have route-specific titles, descriptions,
canonical URLs and social previews. `/discovery/listening`,
`/discovery/queue`, `/discovery/rooms`,
`/discovery/apps` are server-rendered product pages. The apps guide includes
TV, casting and phone remotes; `/discovery/tvs` and `/discover/tv` permanently
redirect there. Explore uses four cards in a two-column grid. The
`/discovery/` prefix avoids claiming existing single-segment room names.

The previous `/discover/` URLs permanently redirect to the corresponding
`/discovery/` page, preserving query parameters. The party guide is folded into
the homepage voting demo: `/discover/party-music` and `/discovery/parties`
redirect directly to `/#voting`, preserving query parameters. Navigation,
canonical URLs,
structured data and the sitemap use only the new paths. Unknown guide names
return 404.

Watch guides use `/discovery/watching`, `/discovery/cinema` and
`/discovery/videos`. Their previous hyphenated URLs permanently redirect
to these paths, preserving query parameters. Navigation, canonical URLs,
structured data and the sitemap use the unhyphenated paths. Policy URLs are
unchanged.

Product copy lives in topic modules under `src/seo/pages/`; `productPages.ts`
and `watchPages.ts` collect those modules for the sitemap. Each discovery topic
has its own route module, importing only its copy and previews. Shared page
layouts accept preview slots rather than importing every showcase. Direct visits
still render complete content and metadata on the server; client navigation
loads the matched route without a static-copy loader request. Intent prefetching
loads that route and its static dependencies together. Keep the lightweight navigation list in
`src/seo/productNavigation.ts` in sync. Keep descriptions factual and public.
`/sitemap.xml` contains only stable product and policy URLs, never live rooms
or session data. `/robots.txt` points to this sitemap. The homepage identifies
the application and its store listings with SoftwareApplication JSON-LD.
`/llms.txt` is a short Markdown index of room types, playback, permissions
and public guides. Documents link to it with `rel="describedby"`. Keep it
independent of room activity, session data and request parameters.
`/faq.md` renders the same questions, answers and guide links as `/faq` from
`src/seo/pages/faq.ts`. The HTML page advertises its Markdown alternate, and
the Markdown response points back to the canonical HTML page. Both text
resources have explicit routes and a one-hour public cache. Crawler rules
stay in `/robots.txt`.
All these public pages also use server-rendered WebSite and WebPage JSON-LD,
with stable canonical `@id` references to the same website and application.
Non-home pages have a two-step BreadcrumbList from the homepage to the current
page, matching the site's actual navigation without inventing an intermediate
`/discovery` landing page. Descriptions reuse the page's existing metadata.
Keep query parameters out of these identities, including room-name prefill.
Do not add this product markup to live rooms, embeds, operational routes, or
error pages. Do not invent ratings, reviews, or unsupported search actions.
The application identity is valid Schema.org markup; Google software-app rich
results additionally require genuine rating/review data, which Zoff does not
currently publish on these pages. Structured data does not guarantee a rich
result. Follow the [Google structured data guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
and [software-app requirements](https://developers.google.com/search/docs/appearance/structured-data/software-app).
Actual room pages use `noindex, follow`, including party/share variants and
the missing-loader-data fallback, while retaining their social-preview metadata.
Keep room URLs crawlable in `robots.txt` so crawlers can read the directive.
Room-creation URLs with `?name=` retain their form prefill and declare the clean
`https://zoff.me/rooms/create` URL as canonical. Do not remove useful query
parameters or apply `noindex` to these alternate product-page URLs.

Social metadata uses a content-hashed PNG from `src/assets/social-card.png`;
its editable vector source is alongside it. Regenerate the PNG at 1200×630
after changing the SVG. Verify page metadata in server-rendered HTML, including
canonical URLs without tracking parameters, rather than relying on hydration.

The Music homepage introduces room creation and sharing, then shows the shared
queue, room controls and phone remotes. A compact generation entry point follows
these core features; the full generation preview belongs on the queue guide.
App screenshots stay on the apps
guide, and the embed configurator stays on the rooms guide. The homepage's
server loader fetches community totals, public rooms, recent summaries and providers in parallel
and awaits the room lists and providers before rendering. Initial requests use the
server loader. Client navigation uses the homepage `clientLoader`, which awaits
the same room lists and providers before navigation.
Music/Watch intent prefetch includes route data; consuming that prefetch retains
ownership of pending optional work. The API client's normal timeout and request cancellation
still apply. Real totals are visible in the server-rendered HTML, including
without JavaScript. They sit above the queue section and count up when visible,
respecting reduced motion. Screen readers receive the full values without
announcing animation frames. Unavailable optional data are omitted; the
public-room browser link stays available even when no rooms are live. Keep copy
short and avoid repeating the same explanation in adjacent sections.

Community totals use `/api/v2/stats?roomType=MUSIC` or `roomType=WATCH`,
matching the server-rendered experience. Both views show rooms, queued items,
and active participants for that type only. Watch labels these as videos and
watchers; Music retains songs and listeners. Counts include all rooms of the
selected type, not just the public live-room preview. The backend keeps each
type's short-lived cache separate; requests without a type retain combined
totals for older clients.

The Music/Watch selector keeps intent and data prefetching and uses a shared sliding
selection pill using a live CSS transform. Supporting browsers animate named
local SVG layers for the hero's sun/moon, with the orbit behind the solid hero surface.
The orb stays centered in both modes. A slow circular eclipse reveals the moon
and its colors over the sun, reversing when returning to Music, without moving
or rotating the orb. The header labels stay in the live header,
outside the artwork, so the pill cannot cover them.
Experience transitions do not capture page snapshots: the card and header stay
live and clickable throughout. All decorative artwork ignores pointer events.
Both directions use the same curved reveal from the visible top edge, without
an ease-in pause or a rectangular wipe when returning to Music.
Complementary circular masks remove the outgoing orb exactly where the incoming
orb is revealed, so the moon's foreground and ring cannot linger beneath the sun.
Only the two orb artwork layers are masked, not their shared ambient glow.
Normal page stacking keeps both layers behind the opaque card, avoiding Safari
snapshot compositing failures and overlap. The opaque hero surface disables
unnecessary backdrop blur.
Only switches between landing pages use this eclipse. The same selector on
discovery and other pages navigates normally without capturing their
content into animation layers. Policy pages omit the Music/Watch selector.
Navigation state enables the eclipse only when
switching directly between landing pages; initial visits show the final artwork.
Page transitions preserve the shared site header. Only policy heroes share a
snapshot name with other policy heroes; the interactive landing hero must not
morph into a legal document. Unrelated content crossfades while matching surfaces
stay stable, using the shared Tailwind `page-transitions` utility and component
transition-name utilities. Reduced motion disables these animations.
The moon retains its original crescent, ring and dark palette; only its light
palette changes to a pale center with stronger violet/cyan edges. Reduced
motion disables the transition. Navigation and the CSS pill slide do not depend
on browser view-transition support. First loads render the selected position
directly, without an entrance animation or layout-dependent JavaScript.

`/rooms/explore` lists twelve public rooms per page, with a live/all filter and
room-name search. The first request uses the server loader, defaulting to live
rooms. Hydration reuses that result without another request. Subsequent filter,
search and page navigation uses the route's `clientLoader` and `@vibes/api`
directly. Components only submit forms and navigate; they do not make REST
requests. Keep the previous results visible while loading and preserve filter
state in the URL. Search and filter changes reset pagination. The pager shows
an inline loading indicator and blocks duplicate pagination while a request is
pending. Existing room tiles are memoized so pending-state changes do not render
the list again. Page changes only reposition results when their heading is above
the viewport, using an immediate scroll rather than the site's smooth scrolling.

The Music/Watch switch stays on the room explorer, retaining the search and
Live/All public filter and resetting pagination when the room type changes.
Unrelated URL parameters and profile saves do not reload the room results.
Real filter changes and explicit refreshes still revalidate. Policy pages also
skip action-driven and query-only revalidation while keeping explicit refresh.

Both loaders use `/api/v3/rooms/public`, ordered by listeners, playlist items and ID,
all descending. The homepage requests only the first three live rooms through
its server loader. The homepage and browser share `PublicRoomTile` from
`@vibes/ui/web`. Keep the web homepage to Live rooms and a Browse all public
link to `/rooms/explore?live=false`; search, filters and pagination belong on
that dedicated route, not in the homepage. The Public setting lists a room in
Browse even without active listeners. The unfiltered browser has a stable sitemap and canonical URL;
search, pagination and filter variants use `noindex, follow`. Deploy the v3
backend endpoint before the frontend. Existing v1 and v2 clients remain supported.

The room-settings section uses a solid themed panel within the shared content
width and the same surfaces as the room cards. A setting and its listener-facing
result share one canvas, without adding a competing headline or logo. Its
three examples have distinct layouts: a listener's search result entering the
queue, the player's skip control obeying permissions, and a finished song either
returning to the queue or leaving it. Each example has one relevant room toggle
beside the action it changes. On phones, a compact selector and switch sit above
one scene. A search result becomes a queue row in the same space, rather than
leaving duplicate songs on screen. The room name sits above the
scene, with a full-width result caption below it. The rooms guide link
sits with the section introduction. Reserve matching space for the lazy-loading
placeholder, every toggle description, scene, and result caption so automatic
transitions never move adjacent content. Touch controls remain at least 44px tall.
Search results,
skip controls, song panels and queue rows reuse `@vibes/ui/web`; compact density
preserves the normal room presentation elsewhere.

Each automatic example shows both switch positions before moving to the next.
Crossfade between examples and restart the scene after a setting changes.
Selecting an example, changing a setting or trying an action pauses the guided
tour so the visitor can inspect the result. Its motion control resumes the tour.
Keep focus within the scene when a focused action disappears. Pause the tour
when keyboard focus is inside a scene that is about to change. Only run while
the scene is in view, and pause in
hidden tabs. Reduced motion leaves the action manual. Automatic examples
do not announce themselves to screen readers. Preview titles remain subordinate
to section headings; do not repeat the introduction inside the canvas.

Discovery guides keep their first two explanations and practical notes visible
in the server-rendered page. Accordions cover follow-up questions about each
topic, including provider availability, room permissions and the difference
between joining a room and pairing a remote. Add useful instructions rather than
repeating homepage sales copy; keep detailed text out of animation captions.

The listening guide shows room chat using the same `ChatMessageLine` renderer
as real conversations. Its local sequence includes messages, adds, votes, skip
votes, skips, removals and name changes, then turns the shared Chat toggle off
to show the queue. The Music panel stays in place and its small Zoff mark spins
at the restart. Watch retains its existing folding transition.
The toggle is also usable manually, including with reduced motion. It changes
only the preview, never the visitor's saved preference. Keep messages bounded,
pause offscreen and in hidden tabs, and reserve the full preview height before
lazy loading. Device settings keep Chat as a compact toggle after the name
field, without explanatory paragraphs.

Request schemas and input controls share limits from `@vibes/models`: 500 for
chat messages, 30 for display names and 100 for room names. Room creation and
reservation, along with profile actions, validate before sending requests and
show the validation message. The backend independently enforces these limits.
Do not apply input limits to returned room/song metadata or existing room URLs.

Public pages provide a keyboard skip link before the header. Shared toggles
expose their label and description separately from the decorative OFF/ON
labels. Playback sliders announce elapsed time and duration. Voting pauses the
queue tour so the focused item remains available. Switching between room names
and AI prompts moves focus to the new input.

Product demos use placeholder songs and artwork in a room named `electro`.
Reuse `QueueItem`, `NowPlayingPlaylistItem`, `PlaybackProgress`, `EmbedQueuePlaylistItem` and
`SegmentedToggle` from `@vibes/ui/web`. Demo state stays in app-owned hooks;
it never sends provider requests or changes a real room. Do not introduce
alternate players, queue rows, equalizers or toggle implementations. Keep
provider links disabled for placeholder songs. The queue and playlist demos
use Framer Motion; playback follows local timers. Music showcases have a labelled
canvas and a pause/resume control. Keep its header, content and caption dimensions
stable, including the lazy placeholder. Queue and chat rows move with transforms
inside reserved slots, not by reflowing the document. Reserve the longest prompt,
status and playback-label sizes too. Check complete automatic cycles and lazy
loading at phone, tablet and desktop widths for layout shifts, not just the first
frame. Queue, chat and settings interactions pause
the guided tour; resuming is explicit. Keep the actual player controls that demonstrate
playback. Automatic motion pauses offscreen and in hidden tabs and respects
reduced motion. Lower-page demos mount through `DeferredContent` near the
viewport. Above-the-fold demos and app screenshots render with the guide.
Deferred previews keep a small Zoff mark in their reserved space while the
module loads. The mark fades out as the ready card fades upward into place,
using only opacity and transforms. Wait for any newly used font weight to settle
before revealing the card, so a late font cannot move its text. Start loading
shortly before the viewport, never delay ready content just to show the loading
state, and reveal each card
only once. Reduced motion shows it immediately without the entrance animation.
Use framed room interfaces for the queue, settings and chat, and an open stage
for listening and remote devices. The settings preview places each switch above
the listener's result. App screenshots overlap in a reserved stage; selection
brings one forward with transforms without fading its content or moving the page.
Keep headings, descriptions and navigation server-rendered. Reserve preview
space while loading so scrolling remains stable. Music and Watch use the same
compact homepage hero geometry, including the form and attribution spacing.
Each mode reserves both heading and description footprints with aria-hidden,
invisible grid content during SSR, so shorter copy cannot resize the card when
switching modes. Provider marks use two reserved rows on narrow screens and one row from the
small breakpoint. Attribution and legal text stay on separate rows. Do not add Watch-only minimum heights.
Only new mode navigation starts the eclipse, never a reload that retains history
state. The initial server and client artwork must match.
The hero typing effect also
pauses when out of view. Keep the sun at its original position in the document,
so it scrolls away with the hero. Its upper half and gradient stay still while
the six lower bands gently narrow and settle in sequence. The shared Tailwind
animation runs on an eight-second loop with staggered phases; keep it still for
reduced motion and pause it when the sun or browser tab is hidden.

The Music generation showcase types a prompt and reveals three illustrative
tracks in reserved queue rows. Watch retains the shared `GenerationSparkles`
sequence. Completed examples reset before the next prompt begins.
Selecting an idea transitions to the new prompt; song changes
and playback-mode changes also use the shared `ContentTransition` component.
Reduced motion shows the completed example without typing or transitions.
The homepage entry button opens and focuses the real generator without
submitting a request. Keep the feature copy and guide links server-rendered.

The Music remote showcase keeps the player visible while the phone pairs, then
demonstrates pause, resume and skip on both screens. On phones,
the compact player sits above the remote so both remain visible together. Use
labelled, thumb-sized playback buttons and a larger seek target. Pairing runs
automatically and the complete sequence repeats while visible. Using a remote
control takes over the local example so an automatic command cannot immediately
undo the visitor's action.
Only announce pairing when the user requests it, rather than on every loop.
Reduced motion leaves pairing manual. All IDs, codes and playback in this demo
are local placeholders; never issue a real pairing request from the showcase.

The shared embed configurator exposes player, playlist, voting, skipping and
autoplay. Keep its small artwork and two queue rows visible without inner
scrolling. Its height matches the settings panel on desktop, and both panels
stack on mobile. The room guide contains setup steps; generated iframe code
belongs only in the real room's embed settings.

Keep all static presentation in Tailwind utilities and shared Tailwind
configuration. Discovery previews have no separate stylesheet. Accordion
content remains in server-rendered HTML, without height or text-opacity
animation. Background decorations must not widen the document or intercept
scrolling. The hero, guides and product sections use the common site layout;
room routes keep their player layout. The old `how-it-works` anchor remains
compatible without a separate jump link.

Optional session and remote reads do not retry during SSR. The profile streams
after the initial document; personal settings wait for it before enabling name
editing, and a saved profile takes precedence over older loader data. Remote
status still resolves before rendering because it gates paired-device playback.
Homepage reads also run on the server without retries.
Homepage statistics and live rooms stream independently after the hero. Their
fallbacks reserve the same space as the resolved content, including three room
slots on phones and one row on larger screens. Empty and failed responses retain
that space. Live-room reads retain their ten-second, per-mode server cache, but
do not block the initial document while pending. Client navigation still awaits
the cached room read. Music and Watch requests remain isolated by room type.

Room creation navigation requests providers directly, without a second server
loader round trip. Public provider configuration uses Wiretyped's
`cacheRequest: true` and `cacheTimeToLive: 300_000` in both the browser and SSR.
SSR reuses the client for the configured internal API origin; arbitrary request
origins do not create shared caches. Concurrent reads share one request.
Cancellation releases each caller separately; the small public request may finish
under its normal timeout to populate the cache without cancelling other readers.
Errors are never cached, and SSR provider reads do not forward session cookies.
Playback, permissions, chat and live counts do not use this configuration cache.

Search and provider metadata lookups receive the router request's abort signal,
including playlist-to-item fallbacks. Superseded reads stop waiting and cannot
replace newer search results. Queue additions, imports and generation submissions
keep their mutation behavior. Cancelling a read does not refund provider quota.

Room-browser pagination prefetches only the approached Previous or Next page
through its client loader. A successful prefetched page expires after five
seconds and is consumed once by navigation; it is not a general live-room cache.
The request key includes search, room type, live filter and both page bounds.
Navigation can join an in-flight prefetch without downloading the page twice.
Preserve request cancellation and timeouts. The local pixel font is preloaded, and the
shared server compresses production responses. Do not introduce external font
stylesheets or request backoff delays on public page loads.

The mobile search and remote pairing captures live in `src/assets/product/`.
Their picture elements offer small and full-size WebP sources with PNG fallbacks.
Supported browsers select one WebP image, not both formats; the image dimensions
and preview stage remain reserved. The shared header and embed preview also
offer WebP with PNG fallback. Keep descriptive screenshot alt text, and empty
alt text for decorative images or logos already named by their parent link.
SoundCloud's provider marks use lossless WebP with their original PNG fallbacks;
YouTube keeps its small SVG marks. Provider names remain available to screen
readers in both themes, independent of the decorative light/dark image choice.
Documentation screenshots live in `docs/screenshots/`; refresh them from the
actual browser UI and keep the organization profile in `zoff-music/.github`
in sync. Retain explicit image dimensions and lazy loading where appropriate.
The social-card SVG uses the circular logo and bundled MSW98UI font.

`SiteLayout` owns the shared header, navigation, personal settings and footer.
`SitePage` owns the content grid; `SiteHero` supplies the common heading scale,
spacing and framed surface. The homepage keeps a centered room-entry form;
guides split their content and preview when space allows.
Policy wording and revision dates must not change as
part of presentation work.

Desktop rooms use the available viewport space below the header, rather than
subtracting a cached header measurement. The player has a shrinkable media row
and a separate, content-sized control row in normal and party views. Keep the
provider mounted when changing views. Header measurement belongs to the header's
own lifecycle and is used only to position mobile share/settings panels; clear
it when the header unmounts and measure again when it returns.

- **Framework**: React 19 + TypeScript with SSR streaming
- **Runtime**: Node.js for production serving
- **State Management**: Zustand for high-performance, selective store subscriptions (playback, UI, auth)
- **Styling**: Tailwind CSS v4 with custom "retro-futuristic" design system and enhanced dark mode
- **API Engine**: `@vibes/api` for type-safe, validated request/response handling
- **Real-time**: Typed SSE subscriptions through `@vibes/api`
- **Build Tool**: Vite with React 19 optimizations and SSR support

## 📁 Source Structure

- `src/routes`: Smolter flat-route modules and colocated route workflows
- `src/components`: Platform-specific room, queue, casting, and layout components
- `src/hooks`: Platform workflows built on the shared typed API
- `server`: Production server entrypoint and SSR asset handling
- `@vibes/ui/web`: Shared DOM controls and provider players
- `@vibes/api`: Typed REST and SSE boundary

## 🔧 Environment Configuration

The platform app supports various environment variables:

```bash
# API Configuration
VITE_API_URL=http://localhost:8080

# Cast Configuration (inherited from root)
VITE_CAST_APP_ID=1FAF5D9F
VITE_CAST_RECEIVER_URL=/casting/receiver/

# Development
NODE_ENV=development|production
PORT=3000
```

## 🚀 Performance Features

- **SSR Streaming**: Immediate HTML delivery with progressive enhancement
- **Smart Prefetching**: Room data loaded server-side to eliminate loading states
- **Optimized Bundles**: Vite code splitting and tree shaking
- **Hot Module Replacement**: Sub-second development feedback
- **Zustand Optimization**: Selective subscriptions prevent unnecessary re-renders

### Critical CSS

The `criticalCss()` Vite plugin from `@vibes/serve/critical-css/vite` compiles
the emitted Tailwind stylesheet into a Beasties extraction plan
(`dist/client/.vite/critical-css.json`). `startServer` (`mode.criticalCss`)
inlines, per document, only the rules its markup can match, and the root loads
the full stylesheet without blocking first paint. It is enabled by default; set
`CRITICAL_CSS=false` to fall back to the blocking stylesheet.

- The build drops rules that cannot affect first paint: `:hover`, `:focus*`,
  `:active`, `::view-transition-*` and transition timing utilities (dropped
  together, so nothing animates before the full stylesheet applies).
- The server keeps both palettes for automatic themes (the theme script adds
  `.dark` before paint), prunes unused custom properties and `@property`
  registrations, and drops the old-browser `@layer properties` fallback, the
  `prefers-color-scheme` copy of `.dark` and `unicode-range` on inline font
  faces. Focus states are kept only for documents that autofocus a control.
- The inline style starts with the full sheet's `@layer` order, so the cascade
  matches the blocking stylesheet.
- Mark regions that are below the fold on every viewport with
  `data-critical="defer"`; their styles arrive with the full stylesheet, and
  they stay hidden (keeping their space) until it applies.
- An inline script activates the full stylesheet as soon as it loads, so a
  failed or slow bundle never leaves the page on the inline subset.
- The client normally waits for the full stylesheet before attaching controls.
  An early error is recorded in the head so the client cannot miss it.
  If the sheet fails or takes longer than one second after startup, hydration
  continues with the inline rules. The app retries a failed or stalled asset
  host stylesheet once from the same path on the page's own origin.
- A `<noscript>` stylesheet keeps JavaScript-disabled rendering unchanged.

Related first-load work in shared packages:

- `ArtworkRevealScript` shows server-rendered playlist artwork as soon as each
  image loads, instead of waiting for hydration. YouTube's 120×90 placeholder for
  a missing WebP stays hidden so `PlaylistItemArtwork` can fall back to JPEG.
- `MotionProvider` fetches framer-motion's animation features after the `load`
  event and an idle callback, so they never compete with the startup bundle.
- `AnimatedNumber` counts up with `requestAnimationFrame` instead of the
  imperative motion engine.

Extraction needs the complete document, so these responses are buffered rather
than streamed. Because the whole document is in hand, `@vibes/serve` compresses
it with Brotli quality 10 (about 15 ms on the libuv thread pool, off the event
loop); streamed and data responses keep the middleware's quality 7. Every SSR
document, including room settings on busy rooms, stays under 14 kB on the wire.

### Initial document and fonts

When the platform uses a separate asset host, the server puts a small guard
immediately after the client module. If the module fails or has not started
after four seconds, the guard requests the same hashed script once from the
page's origin. The first copy to start owns hydration and navigation. A late
response cannot reset a form or attach a second router. This requires the
platform server to keep serving its own `/assets/` files.

The production SSR entry exports `documentPreloads` for the shared server to
send before loaders finish using `103 Early Hints`. The final response also
includes a `Link` header, and the document retains its font and stylesheet preloads for browsers
or proxies that do not support informational responses. This uses preload, not
the retired HTTP/2 server-push mechanism. Only HTML GET requests receive hints.
The shared server also hints the hydration entry and its static imports from
the build manifest. Framework requests can start in parallel with the server's
data loading; the SSR document's modulepreloads remain the fallback. Do not
hint all lazy routes, feature panels or provider SDKs on every page.

The regular Latin font and main stylesheet are preloaded before loaders finish.
The DOM stylesheet excludes native-only components from Tailwind's source scan.
The header logo uses responsive WebP sizes, and provider marks declare their
intrinsic dimensions. Keep these dimensions when replacing brand assets.
The official Plausible npm tracker is bundled into the client build and starts
after load and a paint opportunity, avoiding layout reads during initial rendering.
Platform and Admin send events to `/api/v1/activities`; the backend forwards
them to the configured Plausible instance without application cookies or credentials.
Automatic SPA pageviews, outbound links and tagged events remain enabled.
Do Not Track, Global Privacy Control and `localStorage.plausible_ignore = 'true'`
disable browser analytics. Mobile and Android TV send pageviews to the same
activities endpoint on their configured API origin. Embedded, Cast, remote and
Tizen pages on other origins use the existing direct collector.

In the Plausible settings for `zoff.me`, add the custom properties below under
**Custom Properties**. In the dashboard, select a surface first, then use
**Filter → Property** to narrow it further. For example, select `surface=tv`
and compare `app_platform=android-tv` with `tizen` across the same room pages.

| Property | Breakdown |
| --- | --- |
| `surface` | Web, mobile, TV, Cast, embed, desktop, remote or admin |
| `app_platform` | `browser`, `ios`, `android`, `android-tv`, `tizen`, `google-cast` or `tauri` |
| `app_version` | Mobile, TV and desktop release |
| `device_class` | Mobile phone, tablet or other, TV/Cast receiver, or desktop. For browsers, use Plausible’s built-in Devices report. |
| `desktop_window` | Main or floating player. Tray opens are excluded. |
| `embed_context` | Embed rendered in an iframe or opened standalone |

Existing desktop properties `desktop_os` and `desktop_version` are also sent.
New dimensions populate as updated clients send traffic.

CSS unicode ranges load extended Latin, Greek, Cyrillic, Hebrew, Arabic, Thai
and symbols independently, and bold weight only when needed. A song name in one
script must not download every other script. The generated groups preserve the
original font's complete character coverage. Native font assets are unchanged.
To regenerate the web
subsets after updating the source WOFF2 fonts:

```sh
python3 -m venv /tmp/zoff-font-tools
/tmp/zoff-font-tools/bin/pip install 'fonttools[woff]'
/tmp/zoff-font-tools/bin/python scripts/subset-web-fonts.py
pnpm exec biome format --write packages/tailwind/fonts.css
```

Provider marks are external, content-hashed assets rather than repeated data
URLs in SSR HTML. The header uses a 256px WebP derived from `public/logo.png`;
the original remains available for larger uses. Regenerate it with:

```sh
cwebp -q 85 -resize 256 256 apps/platform/public/logo.png -o apps/platform/src/assets/logo-header.webp
```

The shared background renders its full static appearance in SSR. Decorative
background drift and grid motion start in a post-hydration effect, keeping their
animated layers out of initial SSR paint work. Hydration and controls are not
delayed. Reduced-motion and page-visibility behavior still apply.

Measure production builds with both Brotli and gzip, not Vite's dev server.
Shared API models use tree-shakeable Valibot schemas for runtime validation,
defaults and input limits. Preserve the explicit user-facing validation messages;
do not replace validation with type assertions.
Schema modules and the models entry are side-effect-free.
Admin endpoint definitions live in their own typed client so public
apps do not retain admin schemas. All clients share the same transport options,
timeouts, credentials and validation behavior.

DOM app roots provide `MotionProvider` from `@vibes/ui/web`. Shared controls and
platform animations use Motion's lightweight `m` components with synchronous
`domMin` animation features, so entrances do not wait for another download.
Queue voting controls load their own synchronous `domAnimation` gesture features;
pages without voting controls do not need that gesture bundle at startup.
Room queues use the Web Animations API for visible rows. The fixed row height
lets votes and playback advances animate by their change in position without
measuring the list or loading layout features. Reduced motion disables movement.
The embed playlist and deferred embed showcase also retain layout features.
Keep the provider around route error views as well.

The queue keeps every song in a native ordered list so browser Find can reach
any title or publisher. Only rows in or near the viewport animate. A removed
row in that window stays in its slot until its exit animation finishes, then
the surviving rows slide into position. Offscreen removals take effect immediately.
Visibility changes reset the queue's row animations and discard pending
exits. Returning to the tab shows the current queue immediately.
`packages/ui/tests/queue-animation.integration.test.ts` exercises rapid
removals, voting reorders, tab visibility and reduced motion in a production build.

Platform client builds separate the React runtime, DOM renderer and Router's
core/React modules from the hydration entry. Chunk boundaries follow framework
modules and their dependencies, with entry-aware Router chunks so deferred
routes do not pull extra code into the initial page. This improves independent
caching, not the intrinsic size of React's renderer. Keep server chunking and
legacy player targets unchanged, and compare total transfer size as well as
individual chunks when adjusting these groups.
The remote pairing dialog and QR renderer load on
demand, with intent preloading on pointer entry or keyboard focus. Remote event
subscriptions and playback controls remain active outside the deferred dialog.
The remote event transport loads only when a remote ID is present; unpaired
visitors do not download its API client just to render the header. Subscription
cleanup covers both module loading and connection setup.
Validation uses the API client's Standard Schema integration without a separate
schema compiler or fallback parser.

Platform builds split Smolter flat-route modules into lazy browser chunks. Keep shared
loader functions outside route modules, including canonical-room redirects.
Matched client actions are still imported by the initial SSR document, so the
homepage exports a small action adapter and loads its implementation when the
generator opens. Submission awaits that same module if it is not ready yet.
Room loaders, live subscriptions and both provider players remain eager.
Static input limits come from `@vibes/models/limits`; request schemas use those
same constants without requiring validation code to render a form. The hero's
typing state lives below the landing-page component, so each character updates
the controls rather than the whole page. Its timing, initial SSR placeholder,
visibility pause and reduced-motion behavior stay unchanged.

Stale route-data and manifest-version errors show an explicit latest-version
recovery action instead of the generic failure message. Other errors can retry
the route loaders without reloading the document. Do not add background update
polling or automatic reload loops that interrupt playback or editing. React
Router retains its own missing-module and manifest-mismatch recovery behavior.
Keep eager discovery on footer policy links: removing it saved only about 180
Brotli bytes in the measured discovery response and introduced a click-time
manifest dependency. Common navigation keeps intent prefetching.

The shared server negotiates compression and serves hashed assets with an
immutable one-year cache lifetime. A compressed HTML body below 14 kB is a
useful budget, not a guarantee of a single network round trip or a reason to
split every JavaScript chunk into tiny files. Live room data can change the
document size. Check cold-cache mobile rendering and font requests as well as
compressed byte counts when changing this path.

Web Vite builds use safe three-pass Terser minification and generate Brotli
quality 11 and gzip level 9 sidecars for compressible assets above 1 kB.
Already-compressed images and WOFF2 files are not recompressed. This expensive
work happens during the build, not on each request. SSR JavaScript is not
minified, and browser targets remain unchanged, including Cast's legacy target.

`@vibes/serve` negotiates the prebuilt encodings, honoring client quality values
and preferring Brotli for ties. Responses preserve the original MIME type,
`Vary: Accept-Encoding`, conditional requests, and immutable caching. Assets
without sidecars retain the normal static-server path. Docker copies the full
build output, including sidecars; no extra runtime compression tool is needed.

DOM apps use Preact with the shared Smolter adapter and optional flat-file route
manifest. React Compiler is disabled for these builds; native apps retain their
React runtime. Compatibility imports resolve to Preact in web bundles. Measure
both transfer size and interaction performance when changing memoization.

### Route transitions (Smolter 0.5.6)

Page modules export the shared `viewTransition` callback. Platform keeps its
SSR root shell mounted; only `page-content` crossfades. The header, footer,
background and persistent player do not fade on page navigation. Room entry and
exit use one scene dissolve once route data is ready, with the outgoing scene
held opaque beneath the destination. Docking or restoring a persistent player
reveals the destination through a circle expanding from the navigation control.
The video and circle share their duration and easing. On return, the circle
reveals the room over the stationary homepage as the video moves into place. The floating
controls fade at the dock as the video departs or arrives. Background gradients
and the grid stay still while the player is docked. Same-room panels also commit immediately so
provider iframes stay live. Joining keeps the current page visible with inline
button feedback instead of a blocking loading overlay. Device
settings, filters, hash jumps and the homepage Music/Watch eclipse retain their
own local behavior. Reduced motion and hidden tabs bypass snapshots; rapid
navigation cancels the previous snapshot.

Document departures use Smolter’s `next.leaving` flag. Same-origin handoffs
commit with `crossDocument: []`, preserving the shared stylesheet’s browser
transition into the destination without starting a second SPA capture. Hidden
tabs, reduced motion and cross-origin departures commit immediately. The initial
hydration commit does not start a transition, so it cannot cancel the incoming
browser snapshot. Local development port handoffs retain their entry fallback.

Smolter 0.5.6 nested routing is client-only. Its integrated SSR mount
still uses flat routes. Trailing underscores in standalone route folder names
prevent automatic parent inference without changing public URLs. Do not add
nested layout routes until the integrated SSR/hydration path supports them.

Run `pnpm --filter @vibes/platform test` for the
navigation policy regression cases. Run
`pnpm --filter @vibes/ui test` for document handoffs and
initial-entry coverage.

### YouTube browser and sign-in errors

The player shows a browser-identification message for IFrame API error 153
(missing Referer or equivalent API client identity). Other errors keep the
general embedded-player message. Every YouTube error overlay includes an info
button with browser, header, sign-in, privacy-tool, and built-in-browser help.
The public IFrame API does not identify the exact “not a bot” screen, so do not
classify 101/150 as browser blocks or infer a bot challenge from the user agent.
The help dialog offers a direct YouTube link and preserves the room controls.
The error overlay also offers **Reload player** below the explanation and info
button. It destroys the local YouTube SDK instance and iframe, clears the local
error, and retries the current track at the live playback position and volume.
It does not reload the page or send room playback actions. A failed retry shows
the error overlay again.
Raw provider codes still accompany error-bearing skips for metadata verification.

Reference: https://developers.google.com/youtube/iframe_api_reference#onError
