# Zoff for Raycast

Control the active room in Zoff Desktop without switching windows. The
extension talks to Zoff on your Mac and uses the room you already joined.
It needs no account, token or separate server.

## Install

1. Open Zoff Desktop 0.1.27 or later and join a room.
2. Download **Zoff for Raycast** from the [Apps page](https://zoff.me/discovery/apps#mac-launchers).
3. Open `Zoff-Raycast.rayext` in a version of Raycast that supports extension
   bundles, then search for **Zoff**. Assign a hotkey or alias in Raycast’s
   Extensions settings if you want faster access.

If your Mac does not open the bundle, download the import folder from the
same page, unzip it and keep the Zoff folder on your Mac. Run **Import
Extension** in Raycast and select the folder containing `package.json`.
Raycast can build this copy without a checkout of the Zoff repository.

The VM publishes an updated bundle with each desktop release. To update a
locally installed copy, download the new bundle and import it again.

## Commands

- **Search and Add to Zoff** accepts a search of three or more characters
  or a link. Pick an enabled source, select a result and press Return. Use
  ⌘K for the provider link and ⌘R to refresh the room after changing rooms.
- **Add Link to Zoff** takes a single YouTube video or SoundCloud track link.
- **Skip in Zoff** skips the current item or reports the room’s skip vote.

SoundCloud is available in Music rooms that enable it. Room permissions still
apply. Commands target the floating player when it’s open. If Zoff reports a
timeout, check the queue before trying again.

## Development

From the workspace root with Raycast installed, run

```sh
pnpm install --frozen-lockfile
pnpm --dir apps/raycast dev
```

Run `pnpm --dir apps/raycast validate` for type checking, Biome, tests and the
extension build. The tests also exercise the same `ray bundle` command used
by the [desktop release job](../desktop/README.md#release-pipeline). Desktop’s
version command updates both packages.
