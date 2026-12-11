# Zoff · YouTube API review

Captured on December 11, 2026. The recordings show how someone discovers a YouTube video, sees its public metadata, adds it to a shared room and plays it in the embedded player. Separate recordings cover importing an existing playlist and generating a MUSIC room from a written prompt. Each MP4 has English on-screen captions. Use **View raw** or **Download raw file** if GitHub shows a file page.

## Web

| Recording | What to look for |
| --- | --- |
| [MUSIC search, add, vote and skip](music-search-add-vote-and-skip.mp4) | Search results show the title, channel, duration, artwork and YouTube source. Follow a result into the shared queue. |
| [MUSIC playlist import](music-playlist-import.mp4) | Paste a YouTube Music playlist link, inspect the preview, select **Add all** and see the imported songs in the room. |
| [MUSIC recommendations](music-ai-playlist.mp4) | Enter a prompt and open the resulting room to see the generated queue and its YouTube sources. |
| [MUSIC rejoin and queue](music-rejoin-and-queue.mp4) | Leave the room and rejoin to see its playback and queue. |
| [WATCH video discovery](watch-search-add-vote-and-skip.mp4) | Find a video, inspect its public metadata and add it to the viewing queue. |
| [WATCH host playback](watch-host-seek-and-queue.mp4) | Host controls and the embedded player in a shared viewing room. |

The [two-listener MUSIC recording](music-two-listeners.mp4) shows one listener searching for “ten” and another voting on the queue. Both play the selected video. The [shared playlist import](music-shared-import.mp4) shows a second listener receiving the imported tracks. The [host and viewer recording](watch-two-viewers.mp4) shows a shared WATCH queue and the embedded “Marea (We’ve Lost Dancing)” video from both perspectives. Each angle was recorded separately.

| MUSIC playback | MUSIC search | WATCH playback | WATCH search |
| --- | --- | --- | --- |
| [![MUSIC playback](music-preview.jpg)](music-search-add-vote-and-skip.mp4) | [![MUSIC search](music-search-preview.jpg)](music-search-add-vote-and-skip.mp4) | [![WATCH playback](watch-preview.jpg)](watch-host-seek-and-queue.mp4) | [![WATCH search](watch-search-preview.jpg)](watch-search-add-vote-and-skip.mp4) |

## iOS and Android

The recordings show the two mobile apps side by side. Both run version 0.11.0. The iPhone 17 Pro Max simulator and the Android phone emulator were recorded in separate sessions.

| Recordings | |
| --- | --- |
| [MUSIC search and voting](mobile-music-search-and-voting.mp4) | [MUSIC playlist import](mobile-music-playlist-import.mp4) |
| [MUSIC recommendations](mobile-music-recommendations.mp4) | [WATCH search, seek and rejoin](mobile-watch-search-seek-and-rejoin.mp4) |

## macOS desktop

Captured in the installed Zoff desktop app, version 0.1.19.

| Recordings | |
| --- | --- |
| [MUSIC search and voting](desktop-music.mp4) | [MUSIC playlist import](desktop-import.mp4) |
| [MUSIC recommendations](desktop-recommendations.mp4) | [WATCH playback and search](desktop-watch.mp4) |

## TV and Cast

[Watch the TV and Cast recording](tv-and-cast.mp4). The first segment shows the Android TV app (0.8.0) in an emulator. The second shows the Samsung Tizen app in a browser preview. The third shows the deployed Cast receiver in a browser preview.

## Inputs

For the import, we used [this YouTube Music playlist](https://music.youtube.com/playlist?list=PL-tjaQs3IwzwfK8XrVnPrWOi-UkfZXM_T). For recommendations, we entered “Cool jams that matches fred again vibes on a good summer night”. Opening the linked playlist or repeating the prompt later can produce different results.

## Screenshots

### Web

| Flow | Screenshots |
| --- | --- |
| Discovery and creation | [Home](web-home.png) · [Create room](web-create-room.png) · [Mobile web creation](create-room-mobile.png) |
| MUSIC playback and queue | [Desktop room](room-desktop.png) · [Short window](player-short-window.png) · [Narrow dark queue](queue-dark-mobile.png) · [Narrow light queue](queue-light-mobile.png) |
| Public search results | [YouTube search](web-youtube-search.png) · [Light desktop](search-light-desktop.png) · [Dark mobile web](search-dark-mobile.png) · [SoundCloud comparison](soundcloud-search-mobile.png) |
| Import | [Playlist preview](web-playlist-import.png) · [Queue after import](web-imported-queue.png) |
| Recommendations | [Prompt](web-recommendation-prompt.png) · [Resulting room](web-generated-room.png) |
| Room settings | [Source selection](room-settings-providers.png) · [Mobile web settings](room-settings-mobile.png) |
| WATCH | [Room](web-watch-room.png) · [Video search](web-watch-search.png) · [Host](web-watch-host.png) · [Viewer](web-watch-viewer.png) |

### iOS and Android

| Flow | iOS | Android |
| --- | --- | --- |
| Room library | [iOS](ios-library.png) | [Android](android-library.png) |
| Create a room | [iOS](ios-create-room.png) | [Android](android-create-room.png) |
| Source selection | [iOS](ios-create-sources.png) | [Android](android-create-sources.png) |
| Room settings | [iOS](ios-room-settings.png) | [Android](android-room-settings.png) |
| MUSIC queue | [iOS](ios-music-queue.png) | [Android](android-music-queue.png) |
| YouTube discovery | [iOS](ios-youtube-search.png) | [Android](android-youtube-search.png) |
| Playlist preview | [iOS](ios-playlist-import.png) | [Android](android-playlist-import.png) |
| Queue after import | [iOS](ios-imported-queue.png) | [Android](android-imported-queue.png) |
| Recommendation prompt | [iOS](ios-recommendation-prompt.png) | [Android](android-recommendation-prompt.png) |
| Generated room | [iOS](ios-generated-room.png) | [Android](android-generated-room.png) |
| WATCH playback | [iOS](ios-watch-room.png) | [Android](android-watch-room.png) |
| WATCH discovery | [iOS](ios-watch-search.png) | [Android](android-watch-search.png) |
| WATCH rejoin | [iOS](ios-watch-rejoin.png) | [Android](android-watch-rejoin.png) |

### macOS desktop

| Flow | Screenshots |
| --- | --- |
| Room management | [Library](desktop-library.png) · [Create room](desktop-create.png) · [Room settings](desktop-room-settings.png) |
| MUSIC | [Room and queue](desktop-music.png) · [YouTube search](desktop-youtube-search.png) |
| Playlist import | [Preview](desktop-playlist-import.png) · [Queue after import](desktop-imported-queue.png) |
| Recommendations | [Prompt](desktop-recommendation-prompt.png) · [Generated room](desktop-recommendations.png) |
| WATCH | [Room](desktop-watch.png) · [Video search](desktop-watch-search.png) |

### TV and Cast

| Capture environment | Screenshots |
| --- | --- |
| Android TV emulator | [Room library](android-tv-library.png) · [Room and player](android-tv-room.png) |
| Samsung Tizen browser preview | [Room and player](tizen-tv-room.png) |
| Cast receiver browser preview | [Room and player](cast-dark-desktop.png) |
