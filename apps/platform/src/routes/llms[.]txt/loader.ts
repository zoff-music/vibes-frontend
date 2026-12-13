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
