import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { afterEach, test, vi } from 'vitest';

test('native press feedback runs once without delaying the action, and never for disabled controls', async () => {
  const result = await build({
    entryPoints: ['packages/ui/src/native/components/NativePressable.tsx'],
    bundle: true,
    format: 'esm',
    platform: 'node',
    jsx: 'automatic',
    write: false,
    plugins: [
      {
        name: 'native-controls-fixture',
        setup(builder) {
          builder.onResolve(
            { filter: /^(react|react\/jsx-runtime|react-native)$/ },
            ({ path }) => ({ path, namespace: 'fixture' }),
          );
          builder.onLoad(
            { filter: /.*/, namespace: 'fixture' },
            ({ path }) => ({
              contents: {
                react:
                  'export const createContext = value => ({ value }); export const useContext = context => context.value;',
                'react/jsx-runtime':
                  'export const jsx = (type, props) => ({ type, props });',
                'react-native': 'export const Pressable = "Pressable";',
              }[path],
            }),
          );
        },
      },
    ],
  });
  const { NativePressable, NativePressFeedbackContext } = await import(
    `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].contents).toString('base64')}`
  );
  const calls: string[] = [];
  NativePressFeedbackContext.value = () => {
    calls.push('feedback');
    return new Promise(() => {});
  };
  const onPress = (event: string) => calls.push(event);
  const enabled = NativePressable({
    onPress,
    accessibilityLabel: 'Generate with AI',
  });
  enabled.props.onPress('action');
  assert.deepEqual(calls, ['feedback', 'action']);
  assert.equal(enabled.props.accessibilityLabel, 'Generate with AI');
  NativePressable({ disabled: true, onPress }).props.onPress('disabled');
  NativePressable({}).props.onPress('no action');
  assert.deepEqual(calls, ['feedback', 'action']);
  NativePressFeedbackContext.value = null;
  NativePressable({ onPress }).props.onPress('TV action');
  assert.deepEqual(calls, ['feedback', 'action', 'TV action']);
});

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

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
