# Zoff TV changelog

Every Zoff TV release for Android TV, Google TV and Samsung TVs, newest first.
The newest entry becomes the Google Play and Samsung Seller Office “What’s
New” text (`pnpm --filter @vibes/tv release-notes`), so bullets are written
for people using the app.

## 0.8.6 - 2027-01-02

### Fixes

- Creating another room reuses the list of available music and video services for up to five minutes.
- On Samsung TVs, the join code updates directly on screen when you change rooms.
- Leaving a room on Samsung TV cancels any pending skip request so its result stays out of the next room.

## 0.8.5 - 2027-01-02

### Fixes

- See what’s playing in your saved rooms, even when they’re outside Discover.
- Use your remote to browse 12 rooms at a time. Recent now keeps up to 24 rooms.

## 0.8.4 - 2026-12-28

### Fixes

- Samsung TVs open room links directly, including names with spaces, accents and punctuation. Press Back to return to browsing.
- Opening a room no longer offers to create it again if its playlist fails to load.
- Browsing keeps your place as rooms load. Clearing a search or leaving a room stops pending requests.
- Android TV now follows the app’s dark appearance from launch.
- Zoff Admin now shows Android TV listeners separately from phones and tablets.

## 0.8.3 - 2026-12-23

### Fixes

- A yellow outline shows where the remote is pointing. Cyan marks the selected tab or filter.
- Room entry and search now use consistent text, spacing and button sizes.
- Changing between All, Music and Watch refreshes your last search from the first page.
- Zoff’s usage reports now count active listening without adding extra page views.

## 0.8.2 - 2026-12-11

### Features

- Browse rooms with clearer activity and queue counts on Android TV, Google TV and Samsung TVs.
- Larger queue text and vote counts are easier to read across the room.
- Find the QR code beside the join instructions to add tracks and vote from your phone.

## 0.8.1 - 2026-12-11

### Fixes

- TV usage reports now include the app version and distinguish Samsung TVs
  from Android TV and Google TV devices.
- When you switch rooms, late playback and queue updates from the previous
  room are ignored.

## 0.8.0 - 2026-12-10

### Features

- Typing a room name suggests matching public rooms. Press Down to move into
  the suggestions with the remote.

## 0.7.1 - 2026-12-10

### Fixes

- Text fields keep their padding, and text sits centered vertically.

## 0.7.0 - 2026-12-10

### Features

- A redesigned living-room home and room screen in the style of Zoff Desktop.
- Room browsing shows each room’s cover art and current track straight away.
- A recent rooms strip, plus cleaner remote focus states.

## 0.6.4 - 2026-12-09

### Features

- YouTube and SoundCloud labels sit inline with each track’s artist and
  duration in Up Next.

## 0.6.3 - 2026-12-09

### Features

- Up Next uses compact YouTube and SoundCloud text labels.

### Fixes

- SoundCloud on Samsung TVs stays in sync with the room.
- Playback positions shared with the room are rounded, keeping screens in sync.

## 0.6.2 - 2026-12-01

### Fixes

- The YouTube player never shrinks below its minimum size.
- Official YouTube and SoundCloud branding.
- Changing tracks while paused no longer plays a burst of sound.
- Skipping a track that failed to play reports the error, so it can be
  rechecked.

## 0.6.1 - 2026-11-10

### Features

- See who is in a room in a People view.

### Fixes

- Typing a room’s name opens the existing room, including names with accents
  or special characters.
- SoundCloud starts in sync with the room and shows sharper artwork.
- Live listener counts stay accurate as the room updates.

## 0.6.0 - 2026-10-23

### Features

- Rooms created with AI open at their final name.

## 0.5.2 - 2026-10-22

### Features

- Rooms show their flags.

### Fixes

- Security hardening for the embedded players.
- Remote media keys control the room.

## 0.5.1 - 2026-10-21

### Fixes

- The home screen controls line up, and nothing hides behind floating
  navigation.
- An empty chat no longer looks like it is still loading.

## 0.5.0 - 2026-10-17

### Fixes

- Playlist previews stay a sensible size, and leaving a room keeps your Music or
  Watch choice.
- Resetting playback from a paired remote moves the TV player too.

## 0.4.2 - 2026-10-15

### Fixes

- Rooms open faster.

## 0.4.1 - 2026-10-13

### Features

- Moderators and room hosts get their own badges.

### Fixes

- Samsung TVs start reliably and play YouTube from Zoff’s own player page.
- Older Samsung TVs get a fixed layout, navigation and playback controls.

## 0.4.0 - 2026-10-06

### Features

- Watch rooms: watch YouTube videos together, next to Music rooms.

## 0.3.0 - 2026-10-05

### Features

- Room settings changes appear in chat.

## 0.2.0 - 2026-09-20

### Features

- A refreshed home screen.

### Fixes

- Fixed a freeze at startup on Android TV.

## 0.1.15 - 2026-09-20

### Features

- Room chat.

### Fixes

- Security updates.

## 0.1.14 - 2026-09-02

### Fixes

- Faster, lighter live room updates.

## 0.1.13 - 2026-09-02

### Fixes

- Updated the app’s frameworks.

## 0.1.12 - 2026-08-30

### Fixes

- Faster input checks.

## 0.1.11 - 2026-08-30

### Features

- Songs show who added them, and room queues always cycle.
- Privacy-friendly usage statistics.

## 0.1.10 - 2026-08-26

### Features

- Zoff’s pixel font throughout the app.

## 0.1.9 - 2026-08-26

### Features

- New typography.
- Room admins can turn playlist imports on or off.

## 0.1.8 - 2026-08-16

### Fixes

- Playback stays in time when the TV clock is off or the app resumes.

## 0.1.7 - 2026-08-15

### Fixes

- Playback keeps its position after a reconnect.

## 0.1.6 - 2026-08-15

### Features

- Rooms pick up where they left off after a lost connection.

## 0.1.5 - 2026-08-15

### Features

- Better room discovery and display controls.

### Fixes

- Rooms refresh when the app resumes.

## 0.1.4 - 2026-08-14

### Fixes

- SoundCloud playback is steadier.

## 0.1.3 - 2026-08-13

### Fixes

- Synchronized playback is steadier.

## 0.1.2 - 2026-08-13

### Fixes

- The YouTube player fits the screen without clipping.

## 0.1.1 - 2026-08-12

### Fixes

- Steadier playback layouts.

## 0.1.0 - 2026-08-11

### Features

- First release of Zoff TV for Android TV and Samsung TVs: open a room on the
  big screen, with the queue, listeners and a QR code so guests can add songs
  from their phones.
