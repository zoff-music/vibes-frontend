import { useCallback, useRef, useState } from 'react';
import { setSecureValue } from '@/lib/secure-storage';

// Reflect a tap immediately and serialize writes so the last choice wins.
export function useStoredPreference<T extends string | boolean>(
  key: string,
  initial: T,
  saveWarning: string,
) {
  const [value, setValue] = useState(initial);
  const [warning, setWarning] = useState('');
  const pending = useRef<Promise<void>>(Promise.resolve());
  const save = useCallback(
    (next: T) => {
      setValue(next);
      const write = pending.current.then(async () => {
        const [error] = await setSecureValue(key, String(next));
        if (pending.current === write) setWarning(error ? saveWarning : '');
      });
      pending.current = write;
      return write;
    },
    [key, saveWarning],
  );
  return [{ value, warning }, save] as const;
}
