import { safeWrap } from '@vibes/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useRef } from 'react';
import {
  webPageSearchParam,
  zoffHostname,
  zoffWwwHostname,
} from '@/constants/native-intent';

/**
 * Opens zoff.me links that are web pages rather than rooms (Apps, FAQ,
 * Discovery…) in an in-app browser instead of an unmatched native route.
 */
export function useWebPageLink() {
  const searchParams =
    useLocalSearchParams<Record<string, string | string[]>>();
  const router = useRouter();
  const consumedRef = useRef('');

  const param = searchParams[webPageSearchParam];
  const webPage = Array.isArray(param) ? param[0] : param;

  useEffect(() => {
    if (!webPage || consumedRef.current === webPage) return;

    consumedRef.current = webPage;
    router.replace('/');

    const [error, url] = safeWrap(() => new URL(webPage));
    if (error || !url) return;
    if (url.protocol !== 'https:') return;
    if (url.hostname !== zoffHostname && url.hostname !== zoffWwwHostname)
      return;

    void openBrowserAsync(url.toString());
  }, [router, webPage]);
}
