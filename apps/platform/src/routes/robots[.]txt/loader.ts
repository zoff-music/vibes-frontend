import { siteUrl } from '../../seo/metadata';
import { embedBasePath } from '../../utils/platformPaths';

export function loader() {
  return new Response(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /admin/',
      // Let crawlers see noindex on the bare pages, without crawling tokens.
      'Disallow: /callback?',
      'Disallow: /resources/',
      'Disallow: /remotes/',
      'Allow: /remotes/join$',
      'Disallow: /cast/',
      `Disallow: ${embedBasePath}/`,
      `Sitemap: ${siteUrl}/sitemap.xml`,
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
