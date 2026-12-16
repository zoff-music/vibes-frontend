import type { MetaDescriptor } from '@kasperrt/smolter/preact';
import appsImage from '../assets/social-apps.png?url';
import socialCardUrl from '../assets/social-card.png?url';
import musicImage from '../assets/social-music.png?url';
import watchImage from '../assets/social-watch.png?url';

export const siteUrl = 'https://zoff.me';
export const appStoreUrl =
  'https://apps.apple.com/app/zoff-shared-music-queue/id6799954460';
export const playStoreUrl =
  'https://play.google.com/store/apps/details?id=me.zoff.mobile';
export const tvPlayStoreUrl =
  'https://play.google.com/store/apps/details?id=me.zoff.tv';

export interface PageQuestion {
  title: string;
  body: string;
}

function socialCard(path: string) {
  switch (path) {
    case '/discovery/apps':
      return {
        src: appsImage,
        alt: 'Zoff apps. The mobile player and public room browser.',
      };
    case '/rooms/create?type=watch':
    case '/discovery/watching':
    case '/discovery/cinema':
    case '/discovery/videos':
      return { src: watchImage, alt: 'Zoff. Watch YouTube together.' };
    case '/rooms/create':
    case '/discovery/listening':
    case '/discovery/queue':
    case '/discovery/rooms':
      return { src: musicImage, alt: 'Zoff. Listen to music together.' };
    default:
      return {
        src: socialCardUrl,
        alt: 'Zoff.me above a pixel art skyline and a train at sunset.',
      };
  }
}

export function pageMetadata(
  path: string,
  title: string,
  description: string,
  questions: PageQuestion[] = [],
): MetaDescriptor[] {
  const url = new URL(path, siteUrl).href;
  const card = socialCard(path);
  const image = new URL(card.src, siteUrl).href;
  const isHome = path === '/';
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Zoff',
        item: `${siteUrl}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: title.replace(/\s+\|\s+Zoff$/, ''),
        item: url,
      },
    ],
  };

  return [
    { title },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: 'Zoff' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:image', content: image },
    { property: 'og:image:type', content: 'image/png' },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: card.alt },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: image },
    { name: 'twitter:image:alt', content: card.alt },
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': `${siteUrl}/#website`,
            url: `${siteUrl}/`,
            name: 'Zoff',
            alternateName: ['Zoff | Shared Music Queue', 'ゾフ'],
            inLanguage: 'en',
            about: { '@id': `${siteUrl}/#app` },
          },
          {
            '@type': 'WebPage',
            '@id': `${url}#webpage`,
            url,
            name: title,
            description,
            inLanguage: 'en',
            isPartOf: { '@id': `${siteUrl}/#website` },
            about: { '@id': `${siteUrl}/#app` },
            ...(isHome && { mainEntity: { '@id': `${siteUrl}/#app` } }),
            ...(!isHome && { breadcrumb: { '@id': breadcrumb['@id'] } }),
          },
          ...(!isHome ? [breadcrumb] : []),
          ...(questions.length > 0
            ? [
                {
                  '@type': 'FAQPage',
                  '@id': `${url}#faq`,
                  isPartOf: { '@id': `${url}#webpage` },
                  mainEntity: questions.map((question) => ({
                    '@type': 'Question',
                    name: question.title,
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: question.body,
                    },
                  })),
                },
              ]
            : []),
        ],
      },
    },
  ];
}
