# Zoff Mobile changelog

Every Zoff release for iPhone, iPad and Android phones and tablets, newest
first. The newest entry becomes the App Store and Google Play “What’s New”
text (`pnpm --filter @vibes/mobile release-notes`), so bullets are written
for people using the app.

## 0.11.8 - 2027-01-02

### Fixes

- Zoff loads your saved preferences and fonts together at startup.
- A temporary connection problem when joining a room no longer clears your saved password.
- Changing a room’s settings through the remote keeps your phone’s own sign-in separate.
- When you paste a link to add a track, Zoff checks whether the room supports that source before searching.

## 0.11.7 - 2027-01-02

### Fixes

- See what’s playing and how many tracks or videos are queued in your saved rooms, even when they’re outside Discover.
- Browse 12 rooms at a time. Only the list you’re viewing refreshes while you browse.

## 0.11.6 - 2026-12-28

### Fixes

- Switching rooms or leaving while a room is loading no longer brings the previous room back.
- The remote shows the current room and queue count without downloading the whole queue.
- Closing the Add panel stops its background lookups. Cover colors now follow the current track when you switch songs quickly.
- A playlist or playback error no longer prompts you to create a room that already exists.
- Zoff Admin now shows Android phones and tablets as mobile listeners.

## 0.11.5 - 2026-12-23

### Fixes

- Room entry, search and chat now use the same readable text and spacing. Buttons leave room for what you type.
- Next moves from the remote ID to the pairing code or from a room name to its password. Pairing controls stay above the keyboard.
- Selected tabs and playlist controls are easier to see in light and dark mode. Screen readers announce each settings switch by name.

## 0.11.4 - 2026-12-19

### Fixes

- The store age rating now reflects room chat and confirms Zoff has no location sharing or dating.

## 0.11.3 - 2026-12-16

### Features

- Report a bug on GitHub from Settings › About.

### Fixes

- Switch between tabs on your phone without waiting for a transition.
- Chat hides moderation actions that aren't available for a listener.
- Zoff’s usage reports now count active listening without adding extra page views.

## 0.11.2 - 2026-12-11

### Features

- Discover shows live rooms first, without repeating them in the list below.
- The All, Music and Watch filters take up less space and keep their large tap targets.
- A simpler queue makes it easier to see the next track, votes and playback progress.

## 0.11.1 - 2026-12-11

### Fixes

- Zoff’s aggregate usage reports now include the app version, operating
  system, and whether you’re using a phone or tablet.

## 0.11.0 - 2026-12-11

### Features

- Open What’s New in Settings to read the latest release notes on your phone
  or tablet.
- Tap the smiley-plus below the notes to react with an emoji. Tap again to
  change your reaction.

### Fixes

- Switching rooms drops late updates from the room you just left.

## 0.10.1 - 2026-12-10

### Fixes

- zoff.me links to pages that aren't rooms, like Apps, FAQ or Discovery, now
  open the page in a browser instead of showing "Unmatched Route".
- Room links like zoff.me/yourroom still open straight into the room in the app.

## 0.10.0 - 2026-12-10

### Features

- Typing a room name suggests matching public rooms in a floating card. Tap
  one to join.

## 0.9.1 - 2026-12-10

### Fixes

- Text fields keep their padding on Android, and text sits centered on iOS and
  Android.
- The room name field leaves space for the Join and Create buttons.
- The rotating room name placeholder no longer vibrates.

## 0.9.0 - 2026-12-10

### Features

- A new Discover, Recent, Favourites and My Rooms library with live cover art.
- Rooms have one Up next / Chat / People bar.
- Match cover tint color in Settings adapts the colors to the current track’s
  artwork.
- iPad and wide foldables get large artwork cards, two-column Settings and a
  wider room stage.
- Server and Host mode is a simple segmented choice, and Show chat moved under
  Playback & Room.
- Add Song always shows which provider you are searching, and searches when you
  submit.

### Fixes

- No more white flash while the YouTube player loads.
- Fixed a crash on Android when pressing buttons.
- Keeping the screen awake can no longer crash the app on Android.

## 0.8.8 - 2026-12-09

### Features

- YouTube and SoundCloud labels sit inline with each track’s artist and
  duration, giving titles more room.

## 0.8.7 - 2026-12-09

### Features

- The queue uses compact YouTube and SoundCloud text labels.

### Fixes

- Playback positions shared with the room are rounded, keeping devices in sync.

## 0.8.6 - 2026-12-05

### Features

- Room admins can tap a listener’s name to time them out for five minutes, ban
  them or lift a ban. Restricted listeners can keep listening, but their chat is
  hidden and they cannot take part.

## 0.8.5 - 2026-12-01

### Fixes

- The YouTube player never shrinks below its minimum size; the room scrolls
  instead.
- Official YouTube and SoundCloud branding throughout the app.
- Switching between search and AI playlist fill, or between room name and AI
  prompt, keeps what you typed.
- Clearer privacy information about provider data and private playlist access.

## 0.8.4 - 2026-11-26

### Features

- Importing a private playlist asks you to sign in with the provider and then
  continues the import automatically.

### Fixes

- Search errors explain what went wrong.
- Changing tracks while you have paused no longer plays a burst of sound.
- Skipping a track that failed to play reports the error, so it can be
  rechecked.

## 0.8.3 - 2026-11-10

### Features

- See who is in a room in a People view beside Up next and Chat.
- Scroll-to-top and scroll-to-bottom buttons in the queue and chat.

### Fixes

- Typing a room’s name opens the existing room, including names with accents
  or special characters.
- Room admin permissions refresh after reconnecting, and a wrong admin password
  says so.

## 0.8.2 - 2026-11-03

### Features

- Layouts for Surface Duo and other dual-screen phones, folded and unfolded.

### Fixes

- Live listener counts stay accurate as the room updates.

## 0.8.1 - 2026-10-24

### Fixes

- SoundCloud starts in sync with the room and shows sharper artwork.

## 0.8.0 - 2026-10-23

### Features

- Rooms created with AI open at their final name.

### Fixes

- Only the host can control playback in host mode.

## 0.7.4 - 2026-10-22

### Fixes

- Security hardening for the embedded players.
- The Add tab works on iOS 27.

## 0.7.3 - 2026-10-22

### Fixes

- The native iPhone tab bar is back.

## 0.7.2 - 2026-10-21

### Features

- Rooms show their flags, and admins get compact moderation controls.
- Rounder, glassier buttons and inputs across the app.

### Fixes

- Headphone and lock-screen media buttons control the room.
- Content no longer hides behind the floating tab bar.
- Fixed a startup issue after the move to Expo SDK 58.

## 0.7.1 - 2026-10-20

### Features

- The AI room input animates while it works, with a separate Add button.

### Fixes

- An empty chat no longer looks like it is still loading.
- Sheets stay solid while they close.
- Rooms appear faster and use smaller artwork downloads.

## 0.7.0 - 2026-10-17

### Features

- Remote control for a paired screen’s party view.
- Pinch to zoom when scanning a QR code.

### Fixes

- The QR scanner closes cleanly after pairing.

## 0.6.9 - 2026-10-16

### Fixes

- Playlist previews stay a sensible size, and leaving a room keeps your Music or
  Watch choice.

## 0.6.8 - 2026-10-16

### Fixes

- Cancelled remote refreshes no longer show stale results.

## 0.6.7 - 2026-10-16

### Fixes

- You can disconnect a remote even when no room is playing.
- Resetting playback from a remote moves the paired player too.

## 0.6.6 - 2026-10-16

### Features

- The remote shows the current track’s artwork.

### Fixes

- Remote disconnect moved into the header, and the remote stays in step with the
  room.

## 0.6.5 - 2026-10-16

### Fixes

- The remote shows whether the paired player is actually playing.
- QR pairing links open correctly, and expired pairings explain what happened.

## 0.6.4 - 2026-10-16

### Fixes

- The camera preview is back when pairing a remote.

## 0.6.3 - 2026-10-14

### Fixes

- Fixed a crash at launch on iOS 27.

## 0.6.2 - 2026-10-13

### Fixes

- Rooms load faster.

## 0.6.1 - 2026-10-08

### Features

- Moderators get a gold crown in chat, and room hosts get their own badge.
- “You are hosting” appears when you control playback, with a notice when hosting
  passes to someone else.
- Music and Watch show their own community totals.

## 0.6.0 - 2026-10-06

### Features

- Watch rooms: watch YouTube videos together, next to Music rooms.

## 0.5.0 - 2026-10-05

### Features

- Room settings changes appear in chat.

### Fixes

- Playlist imports explain which tracks were skipped and why.

## 0.4.0 - 2026-09-20

### Features

- A refreshed landing screen.

## 0.3.2 - 2026-09-20

### Fixes

- Simpler device settings, with your name right above the Chat toggle.
- Security updates.

## 0.3.1 - 2026-09-19

### Fixes

- Android no longer shows the previous screen under the room player.
- The chat sits correctly above the keyboard, and long chats stay smooth.
- Browse shows live rooms with search and pages again.

## 0.3.0 - 2026-09-19

### Features

- Room chat.
- Device preferences, including turning chat off.
- Browse live and public rooms with search.

## 0.2.27 - 2026-09-08

### Fixes

- Admins Only Skip replaces Allow Skip, and skip errors say who may skip.
- Song permission errors link straight to the admin login.

## 0.2.26 - 2026-09-03

### Fixes

- Screen layouts are restored.

## 0.2.25 - 2026-09-02

### Fixes

- Faster, lighter live room updates.

## 0.2.24 - 2026-09-02

### Fixes

- Updated the app’s frameworks.

## 0.2.23 - 2026-09-02

### Fixes

- Smoother tab transitions.

## 0.2.22 - 2026-09-02

### Fixes

- Scrollable content shows in full again.

## 0.2.21 - 2026-08-31

### Fixes

- Scrolling lists fade at their edges.

## 0.2.20 - 2026-08-31

### Fixes

- Queue actions line up.

## 0.2.19 - 2026-08-30

### Fixes

- Faster input checks.

## 0.2.18 - 2026-08-30

### Features

- Privacy-friendly usage statistics.

## 0.2.17 - 2026-08-29

### Fixes

- Large playlist imports work better.

## 0.2.16 - 2026-08-29

### Fixes

- The terminal theme covers every screen, and song attribution fits its space.

## 0.2.15 - 2026-08-28

### Fixes

- The queue fits the terminal theme.

## 0.2.14 - 2026-08-28

### Fixes

- Terminal mode is back, and swiping a song reveals who added it.

## 0.2.13 - 2026-08-27

### Features

- Room queues always cycle.

## 0.2.12 - 2026-08-27

### Features

- Songs show who added them.

### Fixes

- Personal settings are in one place.

## 0.2.11 - 2026-08-26

### Features

- Zoff’s pixel font throughout the app.

## 0.2.10 - 2026-08-26

### Features

- New typography.
- Remote pairing links open in the app.

## 0.2.9 - 2026-08-25

### Features

- Zoff room links open in the app.

## 0.2.8 - 2026-08-24

### Fixes

- Playback continues while you move around the app.

## 0.2.7 - 2026-08-24

### Features

- Room admins can turn playlist imports on or off.

## 0.2.6 - 2026-08-16

### Fixes

- Playback stays in time when your clock is off or the app resumes.

## 0.2.5 - 2026-08-15

### Features

- Rooms pick up where they left off after a lost connection.

### Fixes

- One Cast button.

## 0.2.4 - 2026-08-15

### Features

- Better room discovery and display controls.

### Fixes

- Casting works again, and rooms refresh when the app resumes.

## 0.2.3 - 2026-08-14

### Fixes

- SoundCloud playback is steadier, and tablet navigation and the Add button fit
  better.

## 0.2.2 - 2026-08-13

### Fixes

- Synchronized playback is steadier.

## 0.2.1 - 2026-08-12

### Fixes

- iPad uses the same tabs as iPhone, with a floating Add song button.
- Steadier playback layouts.

## 0.2.0 - 2026-08-11

### Features

- Remote control for other Zoff screens, and a richer room experience.
- iPad layouts and an animated Zoff logo.

### Fixes

- Search, toasts, room controls and tablet fullscreen work better.

## 0.1.0 - 2026-08-09

### Features

- First release of Zoff Mobile: join or create a room, search YouTube and
  SoundCloud, and shape a shared queue together.
