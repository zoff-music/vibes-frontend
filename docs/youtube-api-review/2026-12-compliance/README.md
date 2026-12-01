# December 2026 review evidence

Captured on 1 December 2026 from the PR preview, using real provider results. These screenshots document the implementation under review; they are not evidence of production deployment or approval by YouTube.

## Player and attribution

The YouTube iframe has a 200 × 200 CSS-pixel minimum. Short desktop windows scroll instead of shrinking the iframe below that minimum. Measurements: 734 × 606 at 1280 × 800; 734 × 222 at 1280 × 320; 286 × 313 at 320px wide.

Mixed-source queues retain individual provider marks and links. Each symbol occupies 24px of visible height, with 24px of surrounding padding. Monochrome YouTube symbols use Almost Black (#212121) or white and a transparent play triangle. SoundCloud uses its current downloadable compact symbol. Rows vote when clicked; provider links and removal buttons remain separate keyboard-accessible actions.

Search uses the selected provider's full wordmark above its results. Individual search results keep the title, creator, duration, artwork and a separate source link without repeating large provider symbols. Provider selectors, the input container and the search button are all 56px high. Creation and room settings use the same wordmarks. On narrow screens, selectors stack rather than shrink the artwork.

Queue titles keep their original case, creators can wrap, and artwork uses 8px corners. Light-theme votes use dark teal, measured at 5.95:1 against the queue surface.

## Policy references and unresolved sizing question

- [YouTube API branding guidelines](https://developers.google.com/youtube/terms/branding-guidelines) distinguish feature-level logos from per-item icons for intermingled sources and require links to YouTube content or an in-app YouTube component.
- [Current YouTube logo guidance](https://brand.youtube/youtube-logo/) and [icon guidance](https://brand.youtube/youtube-icon/) specify monochrome artwork with a transparent triangle and triangle-based clear space.
- **Sizing requires clarification:** both current brand pages explicitly say a digital minimum height of **100px**, differing from the earlier 20–24px guidance. This implementation uses 24px queue symbols and an approximately 109 × 24px visible selector wordmark. These dimensions must not be described as confirmed compliant with the current 100px wording. Ask YouTube's reviewer to resolve the discrepancy before claiming branding compliance.
- [YouTube developer policies](https://developers.google.com/youtube/terms/developer-policies) cover the player viewport, privacy disclosures and stored API data.
- [SoundCloud API branding](https://developers.soundcloud.com/docs/api/buttons-logos) and [current media kit](https://soundcloud.com/company/media-kit/) supply the current marks and attribution guidance.

The privacy-policy changes describe the shared backend used by web/native clients, public metadata and room visibility, temporary private-playlist authorization, caching, refresh and deletion. The metadata refresh interval is five days.

## Screenshots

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

![Desktop room](room-desktop.png)

![YouTube search](search-light-desktop.png)

![Mobile queue in light theme](queue-light-mobile.png)

![Mobile search in dark theme](search-dark-mobile.png)
