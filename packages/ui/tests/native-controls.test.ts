import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { test } from 'vitest';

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

test('native text inputs use explicit physical padding for cross-platform alignment', () => {
  const primitives = readFileSync(
    'packages/ui/src/native/components/NativePrimitives.tsx',
    'utf8',
  );
  const chat = readFileSync(
    'packages/ui/src/native/components/NativeChatConversation.tsx',
    'utf8',
  );
  assert.match(primitives, /pl-5 text-lg/);
  assert.match(primitives, /trailingAction \? 'pr-2' : 'pr-5'/);
  assert.match(primitives, /pt-2 pb-3\.5/);
  assert.match(
    primitives,
    /textAlignVertical=\{props\.multiline \? 'top' : 'center'\}/,
  );
  assert.match(chat, /<NativeField/);
  assert.doesNotMatch(chat, /<TextInput/);
  assert.match(chat, /returnKeyType="send"/);
});

test('generative animation limits particles and releases the timer and orbit', () => {
  const particles = readFileSync(
    'packages/ui/src/native/components/NativeGenerativeParticles.tsx',
    'utf8',
  );
  assert.match(particles, /current.slice\(-2\)/);
  assert.match(particles, /clearTimeout\(timer\)/);
  assert.match(particles, /Easing.linear/);
  assert.match(particles, /bottom-full/);
  const frame = readFileSync(
    'packages/ui/src/native/components/NativeGenerativeFrame.tsx',
    'utf8',
  );
  assert.match(frame, /useAnimatedProps/);
  assert.match(frame, /strokeDashoffset/);
  assert.match(frame, /cancelAnimation\(orbit\)/);
});

test('generative outline cancels its ignition animation', () => {
  const frame = readFileSync(
    'packages/ui/src/native/components/NativeGenerativeFrame.tsx',
    'utf8',
  );
  assert.match(frame, /cancelAnimation\(ignition\)/);
  assert.match(frame, /duration: 1400/);
  assert.match(frame, /translateX: \(\(1 - spread\) \* size.width\) \/ 2/);
  assert.match(frame, /style=\{ready\}/);
  assert.match(frame, /id="charge-rail"/);
  assert.match(frame, /id="charge-sweep"/);
});

test('native action shapes keep rounded defaults and support pill and circle variants', () => {
  const controls = readFileSync(
    'packages/ui/src/native/components/NativePrimitives.tsx',
    'utf8',
  );
  assert.equal(controls.match(/shape = 'rounded'/g)?.length, 3);
  assert.match(controls, /shape === 'pill' && 'rounded-full'/);
  assert.match(controls, /shape === 'pill' \? 'px-6' : 'px-4'/);
  assert.match(controls, /shape === 'circle' && 'rounded-full'/);
  assert.match(controls, /min-h-13/);
  assert.match(controls, /size-13/);
  assert.match(controls, /shape === 'pill' \? 'text-lg' : 'text-base'/);
  assert.match(controls, /text-native-dark-background/);
});

test('native fields and generative outlines share capsule geometry', () => {
  const frame = readFileSync(
    'packages/ui/src/native/components/NativeGenerativeFrame.tsx',
    'utf8',
  );
  assert.match(frame, /\(size.height - 4\) \/ 2/);
  assert.equal(frame.match(/rx=\{radius\}/g)?.length, 3);
  const field = readFileSync(
    'packages/ui/src/native/components/NativePrimitives.tsx',
    'utf8',
  );
  assert.match(field, /props.multiline \? 'rounded-3xl' : 'rounded-full'/);
  assert.match(field, /focused \? focusBorder : controlBorder/);
});
