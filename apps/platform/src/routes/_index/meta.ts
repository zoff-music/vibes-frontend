import type { MetaFunction } from '@kasperrt/smolter/preact';
import { publicAssetUrl } from '@vibes/ui/web';
import {
  appStoreUrl,
  pageMetadata,
  playStoreUrl,
  siteUrl,
} from '../../seo/metadata';

export const meta: MetaFunction = () => {
  const metadata = pageMetadata(
    '/',
    'Zoff | Listen to Music and Watch Videos Together',
    'Create a free shared room with friends. Queue YouTube and SoundCloud songs or YouTube videos, vote on what plays next and enjoy it together in sync. No account needed.',
  );

  return [
    ...metadata,
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': `${siteUrl}/#app`,
        name: 'Zoff',
        alternateName: [
          'Zoff | Shared Music Queue',
          'Zoff | Watch Together',
          'ゾフ',
        ],
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Web, Android, iOS, Android TV',
        description:
          'Listen to music together with YouTube and SoundCloud, or watch YouTube videos together. Create free shared rooms, generate playlists with AI, vote and chat.',
        url: siteUrl,
        mainEntityOfPage: {
          '@id': `${siteUrl}/#webpage`,
        },
        isAccessibleForFree: true,
        image: new URL(publicAssetUrl('logo.png'), siteUrl).href,
        sameAs: [appStoreUrl, playStoreUrl, 'https://github.com/zoff-music'],
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
    },
  ];
};
