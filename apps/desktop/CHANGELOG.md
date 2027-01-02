# Zoff Desktop changelog

Every Zoff Desktop release for macOS, Windows and Linux, newest first. The
newest entry becomes the notes in the update feed and in Settings › About ›
What’s New, so bullets are written for people using the app.

## 0.1.33 - 2027-01-02

### Features

- The sidebar shows your first six favourites. Choose See all favourites to browse the full list in your library.

### Fixes

- If you switch rooms while one is still loading, a slow reply can no longer take you back to the previous room.
- If a room fails to open in the floating player, you can retry there.

## 0.1.32 - 2027-01-02

### Fixes

- Update downloads in Settings › About now use the same rounded pink-to-cyan bar as the player in both light and dark themes.

## 0.1.31 - 2027-01-02

### Fixes

- Recent, Favourites and My Rooms show what’s playing and how many tracks or videos are queued, even for rooms outside Discover.
- Browse 12 rooms at a time. Opening your library loads just the page you’re viewing.

## 0.1.30 - 2026-12-28

### Fixes

- Room settings follow the room playing in the background. If the connection drops, you can retry without leaving the page.
- The main window and tray player use your saved theme as soon as they open.
- Queue rows stay aligned as you scroll through long playlists.

## 0.1.29 - 2026-12-23

### Fixes

- Search in the library, queue, settings and emoji picker now has consistent text, spacing and keyboard focus.
- Clearing a search keeps the cursor in the field so you can type again right away.
- Search and playlist controls now show when they’re ready to use.

## 0.1.28 - 2026-12-17

### Features

- Zoff’s sunset and neon grid now fill the app icon all the way to the edges.

### Fixes

- Keep typing in Spotlight, Shortcuts or Raycast without getting a “Too many requests” alert between searches. Zoff waits for your latest search and retries once if the room asks it to slow down.

## 0.1.27 - 2026-12-17

### Features

- On Mac, search for a song or video, add a link, or skip in your active room from Shortcuts or Spotlight on macOS 26 and later. If the room uses voting, Skip casts your vote.
- Download the Zoff extension for Raycast from the Apps page to search YouTube or SoundCloud, queue a result with Return, and skip without switching windows.
- Other launchers on macOS and Linux can search, add and skip with the Zoff command line.

## 0.1.26 - 2026-12-17

### Fixes

- Zoff uses less memory in the Library and in rooms, and does less work when minimized. Music and video keep playing in the background.
- On Windows, Zoff remembers your window size and fits the window back on screen if it grew too tall.
- Closing the Cast picker stops device discovery while playback on your TV continues.
- On Windows and Linux, the tray player uses less memory and frees it sooner when you close it.

## 0.1.25 - 2026-12-16

### Features

- Report a bug on GitHub from Settings › About, or search Settings for “bug”.

### Fixes

- Chat hides moderation actions that aren't available for a listener.
- Zoff’s usage reports now count active listening without adding extra page views.

## 0.1.24 - 2026-12-15

### Fixes

- On Windows, clicking X or pressing Alt+F4 in the main window now quits
  Zoff. Use Minimize to keep listening.
- Reopen Zoff from its shortcut or tray icon on Windows, even after it
  starts in the background at sign-in.
- Rooms open faster, and Music labels are easier to read in light mode.

## 0.1.23 - 2026-12-13

### Features

- On Windows, navigation and window controls now share one compact title bar.
  Open the Zoff menu at the top left or press F10 for all your usual commands.

### Fixes

- Windows now shows the right shortcut keys in the toolbar and settings.

## 0.1.22 - 2026-12-11

### Features

- Discover highlights live rooms once, with artwork and the current track.
  The list below shows the other rooms, so you can browse more with less scrolling.
- Room names, listener counts and queue sizes are easier to scan side by side.

## 0.1.21 - 2026-12-11

### Fixes

- Large room libraries open faster and use less memory. Scrolling through
  long queues is smoother, and cover art loads as you slow down.
- Rooms with both YouTube and SoundCloud now load only the player you need.
- Zoff uses less CPU in the background while your music keeps playing.

## 0.1.20 - 2026-12-11

### Fixes

- Desktop usage reports now include the app version and distinguish the main
  window from the floating player. Opening the tray is excluded.

## 0.1.19 - 2026-12-11

### Features

- Cinema mode and Party mode fill the screen. Zoff goes fullscreen and hides
  the sidebar and toolbar, and the join QR code sits neatly under Up Next.
  Press Esc to leave.
- Zoff remembers where you were. Rejoin when you come back is now on by
  default, so closing and reopening Zoff takes you back to your room.
- Loading shows a spinner in the middle of the window instead of small text
  in the corner.

### Fixes

- Software Update now labels updates as Releases.
- Turning on Rejoin when you come back no longer leaves Zoff stuck on
  Loading… the next time it opens.
- If the window ever stops responding on Mac, Zoff offers to reopen it in
  your Library or to check for an update, so you are never stuck. If Zoff
  did not finish opening last time, it starts in your Library.
- Zoff no longer stops responding after you switch rooms or pop the player
  out a few times. Before, the floating player could stay black and clicking
  a room did nothing until you quit and reopened Zoff.
- Installing an update reopens Zoff in place, without leaving a second Zoff
  icon in the Dock.
- Links open in your browser with a normal click, including Open on YouTube
  and Open in Browser from the menus. Before, some did nothing unless you
  ⌘-clicked them.
- A room you paused stays paused when a call ends. Headsets and apps like
  Teams send play as you leave a call, and that used to start the room again.

## 0.1.18 - 2026-12-11

### Features

- Add an emoji to the latest release in Settings → About. Pick a different
  emoji any time to change your reaction.

## 0.1.17 - 2026-12-10

### Fixes

- Clicking a room in your library while another room plays in the floating
  player joins it properly, instead of opening a preview that stalled both
  players.
- Switching between rooms quickly no longer leaves the queue of one room on
  screen while another room's song keeps playing.
- Scroll to bottom in Up Next now reaches the last song, even in rooms with
  thousands of songs.
- The window title always names the room or page you are on, instead of
  sometimes showing an old web page title after you come back to a room.
- Buttons, highlighted text and the Scroll to top and Scroll to bottom
  buttons stay readable on every artwork colour, in light and dark mode.

## 0.0.16 - 2026-12-10

### Features

- Cast a room to a Chromecast or Google TV on your network from the Cast
  button in the player. Zoff opens on the TV the same way it does when casting
  from Chrome or the phone app, and stays in sync with the room.
- Control Zoff from your phone: turn on Settings › Remote Control and scan
  the code. A Remote badge in the toolbar shows while a remote is connected
  and pulses when it sends a command.
- Votes bounce, show a quick +1, and songs glide to their new place in the
  queue.
- With Rejoin on, reopening Zoff takes you straight back to the room you
  were in.
- Settings › About shows YouTube and SoundCloud side by side under Playback
  Services.

### Fixes

- Zoff no longer quits when you open the floating player, leave a room for
  Discovery, or use shortcuts like ⌘L.
- The ⏭ and ⏮ keys on Mac keyboards skip songs when media keys are allowed
  in Privacy & Security.
- Saving room settings shows a small floating "Saving…" instead of pushing
  the page around.
- Notifications are smaller and match the rest of the app.
- The listener count shows once, on the People button.

## 0.0.15 - 2026-12-10

### Features

- Settings › About › What’s New shows the notes for an available update and
  for the version you are running.
- A Full Changelog link in Settings › About, and Help › Release Notes, open
  every Zoff Desktop release.

## 0.0.14 - 2026-12-10

### Features

- On macOS, playback appears in the system Now Playing controls, media keys
  and Touch Bar instead of a separate tray player. Windows and Linux keep the
  optional tray player.
- Discover shows Music and Watch rooms together, with a compact type filter.

### Fixes

- The Touch Bar timeline follows the playing track.
- Activity Monitor lists the app as Zoff.
- Provider labels and the queue search field no longer shift the layout.
- Hovered playlist rows are fully rounded, and listener colors are correct in
  automatic light mode.

## 0.0.13 - 2026-12-10

### Fixes

- macOS downloads and updates are signed with a Developer ID and notarized by
  Apple, so Gatekeeper verifies Zoff when it opens.

## 0.0.12 - 2026-12-10

### Features

- Zoff runs on a built-in native server instead of a bundled Node.js runtime.
  The app is about 13 MB instead of 156 MB and uses far less memory.
- The sidebar and navigation appear immediately at launch. Only content that
  is still loading shows placeholders.
- Typing a room name on Home or New Room suggests matching public rooms. Use
  the arrow keys and Enter, or click a suggestion.

### Fixes

- Zoff frees cached memory after a minute without playback.
- Each window gets only the native commands it needs.

## 0.0.11 - 2026-12-10

### Features

- Room previews show the room’s cover art and current track straight away,
  while live playback catches up.
- The look of the app now matches Zoff Mobile and Zoff TV.

### Fixes

- Privacy-friendly page view counts now include the desktop app.

## 0.0.10 - 2026-12-09

### Features

- Long titles in Up Next scroll on hover or keyboard focus, so you can read
  them in full.
- Up Next animates smoothly when the next track starts.

### Fixes

- Up Next rows have even spacing and fit more tracks on screen. Reduce Motion
  is respected.

## 0.0.9 - 2026-12-09

### Features

- The room toolbar shows how many people are listening or watching. Click the
  count to open People.
- The People tab shows the live count beside its icon.

### Fixes

- Show menu bar icon, Show system tray icon and Open at login moved to
  Settings › General, where they are easier to find.

## 0.0.8 - 2026-12-09

### Features

- YouTube and SoundCloud labels sit inline with each track’s artist and
  duration, giving titles more room.
- Room admins can remove a track with a delete button that appears on hover or
  focus.

## 0.0.7 - 2026-12-09

### Fixes

- Back and Forward use matching chevrons.
- Zoff’s pixel font is used everywhere, including the floating player and the
  tray, instead of the system font.

## 0.0.6 - 2026-12-09

### Features

- Up Next uses compact YouTube and SoundCloud text labels.
- A setting turns the menu bar or system tray icon on or off. It is on by
  default.

## 0.0.5 - 2026-12-09

### Features

- Press ⌘F or Ctrl+F, or choose File › Find…, to filter Up Next by title,
  artist or who added the track.

### Fixes

- Searches in Add Song and the toolbar run when you press Enter or click
  Search, not while you type.
- Room previews no longer cover the mini-player.
- Play/Pause and Skip stay in place when the reset button appears.

## 0.0.4 - 2026-12-09

### Features

- Match cover tint color in Settings › Appearance tints the app with the
  current cover art and fades between tracks. It is off by default.

## 0.0.3 - 2026-12-09

### Features

- An Open floating player button in the transport bar pops the player out into
  its own window.

### Fixes

- Minimizing a room to the mini-player no longer reloads the player or cuts
  the sound.
- Only one player plays at a time: entering a room closes previews and the
  floating player.
- The floating player window opens reliably, including from the mini-player.
- The sidebar has a single Create link for both AI and manual rooms.

## 0.0.2 - 2026-12-09

### Features

- A now-playing popover in the macOS menu bar and the Windows and Linux system
  tray, with artwork, progress, play/pause, skip and volume.
- Closing the last window keeps Zoff running in the menu bar or tray.

## 0.0.1 - 2026-12-09

### Features

- First release of Zoff Desktop: browse rooms, join Music and Watch rooms with
  the official players, and add songs and change settings in windows that float
  over your room.
- Signed in-app updates.
