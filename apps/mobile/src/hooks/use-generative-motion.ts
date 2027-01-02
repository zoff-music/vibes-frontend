import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useReducedMotionPreference } from './use-reduced-motion-preference';

export function useGenerativeMotion() {
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const reducedMotion = useReducedMotionPreference();
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    const app = AppState.addEventListener('change', (state) =>
      setActive(state === 'active'),
    );
    return () => app.remove();
  }, []);
  return {
    visible: focused && active,
    generativeMotion: focused && active && !reducedMotion,
  };
}
