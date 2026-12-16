import { analyticsDisabled } from '@vibes/api';
import { usePlaybackActivity } from '@vibes/shared';
import { TV_PLAYER_PATH } from '@vibes/shared/tv-player';
import { useLayoutEffect, useRef, useState } from 'preact/compat';

const playerUrl =
  import.meta.env.VITE_TV_PLAYER_URL ?? `https://zoff.me${TV_PLAYER_PATH}`;
const playerOrigin = new URL(playerUrl).origin;

interface YouTubeIframePlayerProps {
  isPlaying: boolean;
  positionMs: number;
  sourceId: string;
  title: string;
}

export function YouTubeIframePlayer({
  isPlaying,
  positionMs,
  sourceId,
  title,
}: YouTubeIframePlayerProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [playingSource, setPlayingSource] = useState<string | null>(null);
  const [enabled] = useState(() => !analyticsDisabled());
  const reportsActivity = isPlaying && enabled;
  const startSeconds = Math.min(
    86_400,
    Math.max(0, Math.floor(positionMs / millisecondsPerSecond)),
  );
  const parameters = new URLSearchParams({
    ...(reportsActivity && { activity: '1' }),
    autoplay: isPlaying ? '1' : '0',
    video: sourceId,
    start: String(startSeconds),
  });
  const source = `${playerUrl}?${parameters.toString()}`;
  usePlaybackActivity(reportsActivity && playingSource === source);

  useLayoutEffect(() => {
    setPlayingSource(null);
    if (!reportsActivity) return;
    const receive = (event: MessageEvent<unknown>) => {
      if (
        !frame.current ||
        event.source !== frame.current.contentWindow ||
        event.origin !== playerOrigin
      )
        return;
      if (event.data === 'zoff:tv:playing') setPlayingSource(source);
      if (event.data === 'zoff:tv:inactive') setPlayingSource(null);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [reportsActivity, source]);

  return (
    <iframe
      ref={frame}
      onLoad={() => {
        setPlayingSource(null);
        if (reportsActivity)
          frame.current?.contentWindow?.postMessage(
            'zoff:tv:activity',
            playerOrigin,
          );
      }}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      className="absolute inset-0 block h-full min-h-[200px] w-full min-w-[200px] border-0 bg-black"
      referrerPolicy="strict-origin-when-cross-origin"
      src={source}
      title={title}
    />
  );
}

const millisecondsPerSecond = 1_000;
