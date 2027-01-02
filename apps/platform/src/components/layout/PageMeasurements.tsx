import { useFetcher } from '@kasperrt/smolter/preact';
import { analyticsDisabled } from '@vibes/api';
import type { Measurement } from '@vibes/models';
import { safeWrapAsync } from '@vibes/shared';
import { useEffect, useRef } from 'preact/compat';
import { measurementAction } from '../../constants/activities';

const pages = new Map<string, Measurement['page']>([
  ['/', 'home'],
  ['/rooms/create', 'create'],
  ['/rooms/explore', 'explore'],
  ['/faq', 'faq'],
  ['/discovery/listening', 'listening'],
  ['/discovery/watching', 'watching'],
  ['/discovery/queue', 'queue'],
  ['/discovery/videos', 'videos'],
  ['/discovery/cinema', 'cinema'],
  ['/discovery/rooms', 'rooms'],
  ['/discovery/apps', 'apps'],
]);

interface PageMeasurementsProps {
  pathname: string;
}

export function PageMeasurements({ pathname }: PageMeasurementsProps) {
  const { submit } = useFetcher();
  const post = useRef(submit);
  post.current = submit;
  useEffect(() => {
    const page = pages.get(pathname);
    if (!page || window.self !== window.top || analyticsDisabled()) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    void safeWrapAsync(import('../../utils/measurements')).then(
      ([error, module]) => {
        if (disposed || error || !module) return;
        stop = module.observePage(page, (snapshot) => {
          void post.current(
            { snapshot: JSON.stringify(snapshot) },
            { method: 'post', action: measurementAction },
          );
        });
      },
    );
    return () => {
      disposed = true;
      stop?.();
    };
  }, [pathname]);
  return null;
}
