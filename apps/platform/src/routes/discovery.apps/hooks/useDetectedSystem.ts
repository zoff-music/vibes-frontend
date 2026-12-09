import { safeWrapAsync } from '@vibes/shared';
import { useEffect, useState } from 'preact/compat';
import type { System } from '../utils/downloads';

interface UserAgentData {
  getHighEntropyValues?: (
    hints: string[],
  ) => Promise<{ architecture?: string }>;
}

/**
 * Refines the server's guess in the browser: iPads report a Mac User-Agent,
 * and Chromium reveals Intel Macs through the architecture client hint.
 */
export function useDetectedSystem(initial: System) {
  const [system, setSystem] = useState(initial);
  const [appleSilicon, setAppleSilicon] = useState(true);

  useEffect(() => {
    setSystem(initial);
    if (initial !== 'mac') return;
    if (navigator.maxTouchPoints > 1) {
      setSystem('ios');
      return;
    }

    const data = (navigator as Navigator & { userAgentData?: UserAgentData })
      .userAgentData;
    if (!data?.getHighEntropyValues) return;

    let active = true;
    void safeWrapAsync(data.getHighEntropyValues(['architecture'])).then(
      ([error, values]) => {
        if (active && !error && values?.architecture === 'x86') {
          setAppleSilicon(false);
        }
      },
    );

    return () => {
      active = false;
    };
  }, [initial]);

  return { system, appleSilicon };
}
