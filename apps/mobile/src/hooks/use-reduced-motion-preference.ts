import { safeWrapAsync } from '@vibes/shared';
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export function useReducedMotionPreference() {
  const initial = useReducedMotion();
  const [reduced, setReduced] = useState(initial);
  useEffect(() => {
    let readCurrent = true;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (value) => {
        readCurrent = false;
        setReduced(value);
      },
    );
    void safeWrapAsync(AccessibilityInfo.isReduceMotionEnabled()).then(
      ([error, value]) => {
        if (readCurrent && !error && value !== null) setReduced(value);
      },
    );
    return () => {
      readCurrent = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}
