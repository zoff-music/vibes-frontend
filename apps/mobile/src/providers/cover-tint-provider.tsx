import { safeWrap } from '@vibes/shared';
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
  useEffect,
  useMemo,
  useState,
} from 'react';
import { View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { getSecureValue, setSecureValue } from '@/lib/secure-storage';
import { coverTintPreferenceStorageKey } from '@/lib/storage-keys';
import { usePlaybackSession } from '@/providers/app-provider';
import { useThemePreference } from '@/providers/theme-provider';

interface CoverTintState {
  adaptivePalette: AdaptiveNativePalette | null;
  enabled: boolean;
  hue: number | null;
  loaded: boolean;
}

type CoverTintContextValue = readonly [
  CoverTintState,
  (enabled: boolean) => Promise<void>,
];

const CoverTintContext = createContext<CoverTintContextValue | null>(null);

const hueCache = new Map<string, number | null>();

function buildSamplerHtml(thumbnailUrl: string): string {
  const safeUrl = JSON.stringify(thumbnailUrl);
  return `<!doctype html><html><head><meta charset="utf-8"></head><body><script>
(function () {
  function post(hue) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ url: ${safeUrl}, hue: hue }));
    }
  }
  function dominantArtworkHue(pixels) {
    var weights = new Float64Array(36);
    for (var i = 0; i < pixels.length; i += 4) {
      var r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      var high = Math.max(r, g, b);
      var chroma = high - Math.min(r, g, b);
      if (chroma < 20 || pixels[i + 3] < 128) continue;
      var sector = high === r ? (g - b) / chroma : high === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma;
      var bin = (Math.round(sector * 6) + 36) % 36;
      weights[bin] += chroma;
    }
    var best = 0, hue = null;
    for (var bin = 0; bin < weights.length; bin++) {
      var score = weights[bin] + (weights[(bin + 35) % 36] + weights[(bin + 1) % 36]) / 2;
      if (score > best) { best = score; hue = bin * 10; }
    }
    return hue;
  }
  var img = new Image();
  img.crossOrigin = 'anonymous';
  img.onerror = function () { post(null); };
  img.onload = function () {
    try {
      var canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      var ctx = canvas.getContext('2d');
      if (!ctx) return post(null);
      ctx.drawImage(img, 0, 0, 32, 32);
      var data = ctx.getImageData(0, 0, 32, 32).data;
      post(dominantArtworkHue(data));
    } catch (_err) {
      post(null);
    }
  };
  img.src = ${safeUrl};
})();
</script></body></html>`;
}

export function CoverTintProvider({ children }: PropsWithChildren) {
  const { playback } = usePlaybackSession();
  const [{ resolvedScheme }] = useThemePreference();
  const [enabled, setEnabledState] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [hue, setHue] = useState<number | null>(null);

  const thumbnailUrl = playback?.currentPlaylistItem?.thumbnailUrl ?? null;

  useEffect(() => {
    let active = true;
    void getSecureValue(coverTintPreferenceStorageKey).then(([, stored]) => {
      if (!active) return;
      setEnabledState(stored === 'true');
      setLoaded(true);
    });

    return () => {
      active = false;
    };
  }, []);

  const setEnabled = useCallback(async (next: boolean) => {
    setEnabledState(next);
    if (!next) setHue(null);
    await setSecureValue(
      coverTintPreferenceStorageKey,
      next ? 'true' : 'false',
    );
  }, []);

  const cachedHue =
    enabled && thumbnailUrl && hueCache.has(thumbnailUrl)
      ? (hueCache.get(thumbnailUrl) ?? null)
      : undefined;

  useEffect(() => {
    if (!enabled || !thumbnailUrl) {
      setHue(null);
      return;
    }
    if (cachedHue !== undefined) {
      setHue(cachedHue);
    }
  }, [cachedHue, enabled, thumbnailUrl]);

  const handleSamplerMessage = useCallback(
    (event: WebViewMessageEvent) => {
      const [error, parsed] = safeWrap(
        () =>
          JSON.parse(event.nativeEvent.data) as {
            url?: string;
            hue?: number | null;
          },
      );
      if (error || !parsed?.url) return;
      const nextHue =
        typeof parsed.hue === 'number' && Number.isFinite(parsed.hue)
          ? parsed.hue
          : null;
      hueCache.set(parsed.url, nextHue);
      if (parsed.url === thumbnailUrl) {
        setHue(nextHue);
      }
    },
    [thumbnailUrl],
  );

  const activeHue = enabled ? hue : null;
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
    () => [{ adaptivePalette, enabled, hue: activeHue, loaded }, setEnabled],
    [activeHue, adaptivePalette, enabled, loaded, setEnabled],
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
      { adaptivePalette: null, enabled: false, hue: null, loaded: false },
      async () => {},
    ] as const;
  }

  return context;
}
