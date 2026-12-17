import { siteUrl } from '../../seo/metadata';

const guide = `# Zoff

> Zoff lets you listen to music or watch videos in sync for free. Open a room link in your browser for a shared queue and chat. No Zoff account or app needed.

Music rooms support YouTube music videos and SoundCloud tracks. Watch rooms support YouTube videos only. Each device uses the provider’s official player, so availability can vary.

Server mode advances automatically. Host mode follows one person’s player. Votes rank upcoming items. Server mode also supports voting to skip the current item.

Admins can restrict adding and skipping. Anyone with an unlisted room’s name or link can join. Admin passwords protect settings.

## Start here

- [Create a Music room](${siteUrl}/rooms/create)
- [Create a Watch room](${siteUrl}/rooms/create?type=watch)
- [Join by name](${siteUrl}/)
- [Explore public rooms](${siteUrl}/rooms/explore)
- [FAQ and troubleshooting (Markdown)](${siteUrl}/faq.md)

## AI agents

MCP (Streamable HTTP) at ${siteUrl}/api/v1/mcp. No key for list_rooms, find_room (exact name) or list_songs. Use itemId for remove_song.

For writes, have the user set X-Zoff-Agent-Key from ${siteUrl}/settings/agents in client secrets. Never ask for keys in chat.

No media search. Find music on Zoff or elsewhere. Pass links or IDs to add_song, add_songs or add_playlist. SoundCloud playlists need a link. Omit metadata.

## Guides

- [Listening across devices](${siteUrl}/discovery/listening)
- [Playlist imports, AI playlists and voting](${siteUrl}/discovery/queue)
- [Watching YouTube together](${siteUrl}/discovery/watching)
- [Shared video queues](${siteUrl}/discovery/videos)
- [Watch parties and Cinema mode](${siteUrl}/discovery/cinema)
- [Permissions, skips and embeds](${siteUrl}/discovery/rooms)
- [Desktop, mobile, TV, Chromecast and remotes](${siteUrl}/discovery/apps)

## Policies

- [Privacy](${siteUrl}/privacy-policy)
- [Terms of service](${siteUrl}/terms-of-service)
- [Report a security issue](${siteUrl}/security)
`;

export function loader() {
  return new Response(guide, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
