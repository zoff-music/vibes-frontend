import { siteUrl } from '../../seo/metadata';

export function loader() {
  return new Response(
    [
      '# Zoff: Listen to Music and Watch Videos Together',
      '',
      '> Zoff is a free shared queue for listening to music and watching videos together. No account is required.',
      '',
      'Create a Music or Watch room, share its link, add supported YouTube or SoundCloud songs or YouTube videos, and vote on what plays next. Each room has its own playback and permission settings. Provider availability and playback restrictions still apply.',
      '',
      '## Get started',
      '',
      `- [Zoff](${siteUrl}/): Shared music and watch rooms, and live public rooms.`,
      `- [Create a room](${siteUrl}/rooms/create): Configure a new music or watch room.`,
      `- [Explore rooms](${siteUrl}/rooms/explore): Browse and search public rooms.`,
      '',
      '## Product guides',
      '',
      `- [Listen together](${siteUrl}/discovery/listening): Shared listening and room chat.`,
      `- [Watch together](${siteUrl}/discovery/watching): Watching YouTube videos in sync.`,
      `- [Shared queue](${siteUrl}/discovery/queue): Collaborative queues and playlist generation.`,
      `- [Shared video queue](${siteUrl}/discovery/videos): Adding and voting on videos together.`,
      `- [Watch parties](${siteUrl}/discovery/cinema): Video nights with room chat.`,
      `- [Room settings](${siteUrl}/discovery/rooms): Playback modes and room controls.`,
      `- [Apps](${siteUrl}/discovery/apps): Desktop, mobile, iPad, TV, and Cast apps.`,
      `- [FAQ](${siteUrl}/faq): Answers about music and watch rooms, the queue, settings and devices.`,
      '',
      '## Policies',
      '',
      `- [Privacy policy](${siteUrl}/privacy-policy): Data handling and privacy.`,
      `- [Terms of service](${siteUrl}/terms-of-service): Rules for using Zoff.`,
      `- [Security](${siteUrl}/security): Security information and reporting.`,
      '',
      'This file is a navigation guide, not a grant of permission to access private rooms or user data. It does not replace the policies above or robots.txt.',
      '',
    ].join('\n'),
    {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    },
  );
}
