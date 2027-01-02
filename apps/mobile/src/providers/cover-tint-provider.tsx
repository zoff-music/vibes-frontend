import {
  type AdaptiveNativePalette,
  buildAdaptiveCssVariables,
  buildAdaptiveNativePalette,
  defaultAdaptiveCssVariables,
} from '@vibes/ui/shared';
import { VariableContextProvider } from 'nativewind';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useStoredPreference } from '@/hooks/use-stored-preference';
import { coverTintPreferenceStorageKey } from '@/lib/storage-keys';
import { usePlaybackSession } from '@/providers/app-provider';
import { useStartupPreferences } from '@/providers/startup-preferences';
import { useThemePreference } from '@/providers/theme-provider';
import { buildSamplerHtml, readArtworkHue } from '@/utils/cover-tint';

interface CoverTintState {
  adaptivePalette: AdaptiveNativePalette | null;
  enabled: boolean;
  hue: number | null;
  warning: string;
}

type CoverTintContextValue = readonly [
  CoverTintState,
  (enabled: boolean) => Promise<void>,
];

const CoverTintContext = createContext<CoverTintContextValue | null>(null);

const maxCachedCovers = 64;

export function CoverTintProvider({ children }: PropsWithChildren) {
  const { playback } = usePlaybackSession();
  const [{ resolvedScheme }] = useThemePreference();
  const { coverTint } = useStartupPreferences();
  const [{ value: enabled, warning }, setEnabled] = useStoredPreference(
    coverTintPreferenceStorageKey,
    coverTint,
    'Cover tint changed for this session, but could not be saved.',
  );
  const [hues, setHues] = useState<ReadonlyMap<string, number | null>>(
    () => new Map(),
  );

  const thumbnailUrl = playback?.currentPlaylistItem?.thumbnailUrl ?? null;

  const cachedHue =
    enabled && thumbnailUrl ? hues.get(thumbnailUrl) : undefined;
  const handleSamplerMessage = useCallback(
    (event: WebViewMessageEvent) => {
      if (!thumbnailUrl) return;

      const hue = readArtworkHue(event.nativeEvent.data, thumbnailUrl);
      if (hue === undefined) return;

      setHues((previous) => {
        const next = new Map(previous);
        next.set(thumbnailUrl, hue);
        if (next.size > maxCachedCovers) {
          const oldest = next.keys().next();
          if (!oldest.done) next.delete(oldest.value);
        }
        return next;
      });
    },
    [thumbnailUrl],
  );

  const activeHue = cachedHue ?? null;
  const adaptivePalette = useMemo(
    () =>
      activeHue !== null
        ? buildAdaptiveNativePalette(activeHue, resolvedScheme)
        : null,
    [activeHue, resolvedScheme],
  );

  const cssVariables = useMemo(
    () =>
      activeHue !== null
        ? buildAdaptiveCssVariables(activeHue, resolvedScheme)
        : null,
    [activeHue, resolvedScheme],
  );

  const value = useMemo<CoverTintContextValue>(
    () => [{ adaptivePalette, enabled, hue: activeHue, warning }, setEnabled],
    [activeHue, adaptivePalette, enabled, warning, setEnabled],
  );

  const shouldSample =
    enabled && Boolean(thumbnailUrl) && cachedHue === undefined;

  const content = (
    <>
      {children}
      {shouldSample && thumbnailUrl && (
        <View
          pointerEvents="none"
          className="pointer-events-none absolute top-0 left-0 size-px opacity-0"
        >
          <WebView
            key={thumbnailUrl}
            javaScriptEnabled
            originWhitelist={['*']}
            source={{
              baseUrl: 'https://zoff.me/',
              html: buildSamplerHtml(thumbnailUrl),
            }}
            onMessage={handleSamplerMessage}
          />
        </View>
      )}
    </>
  );

  return (
    <CoverTintContext.Provider value={value}>
      <VariableContextProvider
        value={cssVariables ?? defaultAdaptiveCssVariables}
      >
        {content}
      </VariableContextProvider>
    </CoverTintContext.Provider>
  );
}

export function useCoverTint(): CoverTintContextValue {
  const context = useContext(CoverTintContext);
  if (!context) {
    return [
      { adaptivePalette: null, enabled: false, hue: null, warning: '' },
      async () => {},
    ] as const;
  }

  return context;
}
