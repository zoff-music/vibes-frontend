import { productPages } from '../../../seo/productPages';
import { watchPages } from '../../../seo/watchPages';

/**
 * Every stable public page, music and watch alike. Room, session, settings,
 * resource and redirect-only paths (such as the retired /features pages)
 * never belong here.
 */
export const sitemapPaths: readonly string[] = [
  '/',
  '/rooms/create',
  '/rooms/create?type=watch',
  '/rooms/explore',
  ...productPages.map((page) => `/discovery/${page.slug}`),
  ...watchPages.map((page) => `/discovery/${page.slug}`),
  '/faq',
  '/privacy-policy',
  '/terms-of-service',
  '/security',
];
