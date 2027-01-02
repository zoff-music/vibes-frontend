import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';

test('landing refresh does not reset the whole page', () => {
  const screen = readFileSync(
    'apps/mobile/src/components/rooms/rooms-screen.tsx',
    'utf8',
  );
  assert.match(screen, /useScrollOffset\(landingScroll\)/);
  assert.match(screen, /translateY: Math.min\(landingOffset.value, 0\)/);
  assert.doesNotMatch(screen, /scrollTo\(\{\s*y: 0/);
});

test('mobile root keeps safe-area providers mounted before font loading', () => {
  const root = readFileSync('apps/mobile/src/app/_layout.tsx', 'utf8');
  assert.match(
    root,
    /<SafeAreaProvider initialMetrics=\{initialWindowMetrics\}>/,
  );
  assert.match(root, /<ScreenInsetsProvider>/);
  assert.doesNotMatch(root, /if \(!fontsLoaded\)/);
});

test('landing room placeholder animation does not vibrate on text ticks', () => {
  const hook = readFileSync(
    'apps/mobile/src/hooks/use-landing-placeholder.ts',
    'utf8',
  );
  assert.doesNotMatch(hook, /triggerSelectionFeedback|expo-haptics/);
});

test('the landing room field uses the native input spacing', () => {
  const roomsScreen = readFileSync(
    'apps/mobile/src/components/rooms/rooms-screen.tsx',
    'utf8',
  );
  assert.doesNotMatch(roomsScreen, /inputClassName|pr-32|pr-44/);
});
