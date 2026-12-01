# December 2026 review evidence

Captured on 1 December 2026 from the PR preview, using real provider results. These screenshots document the implementation under review; they are not evidence of production deployment or approval by YouTube.

## Player and attribution

The YouTube iframe and native WebView players enforce a 200 × 200 CSS-pixel/dp minimum viewport across platform web, embed, mobile, Android TV, Samsung Tizen TV, and Cast. Short desktop windows scroll instead of shrinking the iframe below that minimum. Measurements: 734 × 606 at 1280 × 800; 734 × 222 at 1280 × 320; 286 × 313 at 320px wide.

Mixed-source queues, Now Playing cards, and search results across web, mobile, remote, embed, Cast, Android TV, and Samsung Tizen TV retain official provider attribution marks. Standard YouTube symbols occupy 24px (24dp) of visible height (`34 × 24`) with 12px (12dp) of clear space on every side (exceeding the play triangle height of ~10.3px); 10-foot TV/Cast Now Playing marks occupy 28px/28dp (`40 × 28`) with 16px/16dp clear space (exceeding the 12px triangle height). Monochrome YouTube symbols use Almost Black (#212121) or white and a transparent play triangle. SoundCloud uses its current downloadable compact symbol optically matched inside the same attribution zone above its 24px minimum width. Rows vote when clicked; provider links and removal buttons remain separate keyboard-accessible actions.

Search uses the selected provider's official full wordmark above its results on web, remote, and mobile, and each individual search result shows title, creator, duration (off the thumbnail), artwork, and a clickable official provider icon linking directly to YouTube or SoundCloud. Provider selectors, the input container, and the search button are aligned at 56px height. Room creation and room settings use the same official wordmarks on web, remote, and mobile. On narrow screens, selectors stack rather than shrink the artwork.

Queue titles keep their original case, artwork uses 8px corners, and light-theme votes use dark teal for high contrast against the queue surface.

## Policy references and unresolved sizing question

- [YouTube API branding guidelines](https://developers.google.com/youtube/terms/branding-guidelines) distinguish feature-level logos from per-item icons for intermingled sources and require links to YouTube content or an in-app YouTube component.
- [Current YouTube logo guidance](https://brand.youtube/youtube-logo/) and [icon guidance](https://brand.youtube/youtube-icon/) specify monochrome artwork with a transparent triangle and triangle-based clear space.
- **Sizing requires clarification:** both current brand pages explicitly say a digital minimum height of **100px**, differing from the earlier 20–24px guidance. This implementation uses 24px queue symbols and an approximately 109 × 24px visible selector wordmark. These dimensions must not be described as confirmed compliant with the current 100px wording. Ask YouTube's reviewer to resolve the discrepancy before claiming branding compliance.
- [YouTube developer policies](https://developers.google.com/youtube/terms/developer-policies) cover the player viewport, privacy disclosures and stored API data.
- [SoundCloud API branding](https://developers.soundcloud.com/docs/api/buttons-logos) and [current media kit](https://soundcloud.com/company/media-kit/) supply the current marks and attribution guidance.

The privacy-policy changes describe the shared backend used by web/native clients, public metadata and room visibility, temporary private-playlist authorization, caching, refresh and deletion. The metadata refresh interval is five days.

## Screenshots

### Web (Platform, Cast, and Samsung Tizen TV)

| View | Screenshot |
| --- | --- |
| Desktop room, dark | [Full image](room-desktop.png) |
| Short desktop window, 1280 × 320 | [Full image](player-short-window.png) |
| Queue, 390px dark | [Full image](queue-dark-mobile.png) |
| Queue, 320px light | [Full image](queue-light-mobile.png) |
| YouTube search, desktop light | [Full image](search-light-desktop.png) |
| YouTube search, 390px dark | [Full image](search-dark-mobile.png) |
| SoundCloud search, 390px light | [Full image](soundcloud-search-mobile.png) |
| Create room, 390px dark | [Full image](create-room-mobile.png) |
| Room settings, 390px dark | [Full image](room-settings-mobile.png) |
| Cast receiver, 1280 × 720 dark | [Full image](cast-dark-desktop.png) |
| Samsung Tizen TV room, 1280 × 720 dark | [Full image](tizen-tv-room.png) |

### Native Simulators & Emulators (iOS, Android, and Android TV)

| Platform & View | Screenshot |
| --- | --- |
| iOS Simulator (iPhone 17 Pro) — Room & queue, light | [Full image](ios-room-queue.png) |
| iOS Simulator (iPhone 17 Pro) — YouTube search, light | [Full image](ios-search-youtube.png) |
| iOS Simulator (iPhone 17 Pro) — Create room, light | [Full image](ios-create-room.png) |
| iOS Simulator (iPhone 17 Pro) — Room settings, light | [Full image](ios-room-settings.png) |
| Android Emulator (medium_phone) — Room & queue, dark | [Full image](android-room-queue.png) |
| Android Emulator (medium_phone) — YouTube search, dark | [Full image](android-search-youtube.png) |
| Android Emulator (medium_phone) — Room settings, dark | [Full image](android-room-settings.png) |
| Android TV Emulator (vibes_tv) — Room & queue, 1080p dark | [Full image](android-tv-room.png) |

![Desktop room](room-desktop.png)

![YouTube search](search-light-desktop.png)

![Mobile queue in light theme](queue-light-mobile.png)

![Mobile search in dark theme](search-dark-mobile.png)

![Cast receiver in dark theme](cast-dark-desktop.png)

![Samsung Tizen TV room](tizen-tv-room.png)

![iOS Simulator room and queue](ios-room-queue.png)

![iOS Simulator YouTube search](ios-search-youtube.png)

![Android emulator room and queue](android-room-queue.png)

![Android emulator YouTube search](android-search-youtube.png)

![Android TV emulator room](android-tv-room.png)
