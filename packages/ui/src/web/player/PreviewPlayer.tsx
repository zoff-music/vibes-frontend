import type { PlaylistItem } from '@vibes/models';
import { safeWrap } from '@vibes/shared';
import { useEffect, useMemo, useRef } from 'preact/compat';
import { YouTubeFrame } from './YouTubeFrame';
import type { YouTubeOptions, YouTubeReadyEvent } from './youtube';

interface PreviewPlayerProps {
  playlistItem: PlaylistItem;
  /** Where the room is right now; the preview joins it there. */
  startMs: number;
  volume: number;
  className?: string;
  onEnded: () => void;
  onError: () => void;
}

/**
 * Plays one item through the provider's own visible player, starting at the
 * room's live position, without joining the room or touching room state.
 * Remount it (key) for a different item.
 */
export function PreviewPlayer({
  playlistItem,
  startMs,
  volume,
  className,
  onEnded,
  onError,
}: PreviewPlayerProps) {
  if (playlistItem.sourceType === 'soundcloud') {
    return (
      <SoundCloudPreview
        playlistItem={playlistItem}
        startMs={startMs}
        volume={volume}
        onEnded={onEnded}
        onError={onError}
        {...(className && { className })}
      />
    );
  }

  return (
    <YouTubePreview
      playlistItem={playlistItem}
      startMs={startMs}
      volume={volume}
      onEnded={onEnded}
      onError={onError}
      {...(className && { className })}
    />
  );
}

function YouTubePreview({
  playlistItem,
  startMs,
  volume,
  className,
  onEnded,
  onError,
}: PreviewPlayerProps) {
  // Where to join is fixed at mount; a new item remounts the preview.
  const start = useRef({ startMs, at: Date.now() });
  const opts = useMemo<YouTubeOptions>(
    () => ({
      host: 'https://www.youtube-nocookie.com',
      height: '100%',
      width: '100%',
      playerVars: {
        autoplay: 1,
        controls: 1,
        disablekb: 0,
        enablejsapi: 1,
        fs: 1,
        modestbranding: 1,
        rel: 0,
        playsinline: 1,
        origin: window.location.origin,
      },
    }),
    [],
  );

  const onReady = ({ target }: YouTubeReadyEvent) => {
    const elapsed = Date.now() - start.current.at;
    safeWrap(() => {
      target.setVolume(Math.round(volume * 100));
      target.seekTo((start.current.startMs + elapsed) / 1000, true);
      target.playVideo();
    });
  };

  return (
    <YouTubeFrame
      videoId={playlistItem.sourceId}
      opts={opts}
      className={className ?? 'size-full'}
      onReady={onReady}
      onStateChange={() => {}}
      onEnd={onEnded}
      onError={onError}
    />
  );
}

const soundCloudApi = 'https://w.soundcloud.com/player/api.js';

function loadSoundCloudApi() {
  return new Promise<void>((resolve, reject) => {
    if (window.SC) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${soundCloudApi}"]`,
    );
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(), { once: true });
    if (!existing) {
      script.src = soundCloudApi;
      script.async = true;
      document.body.append(script);
    }
  });
}

function SoundCloudPreview({
  playlistItem,
  startMs,
  volume,
  className,
  onEnded,
  onError,
}: PreviewPlayerProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const callbacks = useRef({ onEnded, onError });
  callbacks.current = { onEnded, onError };
  // Where to join is fixed at mount; a new item remounts the preview.
  const start = useRef({ startMs, volume });
  const src = useMemo(() => {
    const url = playlistItem.sourceId.startsWith('http')
      ? playlistItem.sourceId
      : `https://api.soundcloud.com/tracks/${playlistItem.sourceId}`;
    const query = new URLSearchParams({
      url,
      auto_play: 'true',
      hide_related: 'true',
      show_comments: 'false',
      show_reposts: 'false',
      show_teaser: 'false',
      show_user: 'true',
      show_artwork: 'true',
      visual: 'true',
    });

    return `https://w.soundcloud.com/player/?${query}`;
  }, [playlistItem.sourceId]);

  useEffect(() => {
    const startedAt = Date.now();
    let disposed = false;

    void loadSoundCloudApi().then(
      () => {
        const iframe = frame.current;
        if (disposed || !iframe || !window.SC) return;
        const widget = window.SC.Widget(iframe);
        const events = window.SC.Widget.Events;
        widget.bind(events.READY, () => {
          safeWrap(() => {
            widget.setVolume(Math.round(start.current.volume * 100));
            widget.seekTo(start.current.startMs + Date.now() - startedAt);
            widget.play();
          });
        });
        widget.bind(events.FINISH, () => callbacks.current.onEnded());
        widget.bind(events.ERROR, () => callbacks.current.onError());
      },
      () => callbacks.current.onError(),
    );

    return () => {
      disposed = true;
    };
  }, []);

  return (
    <iframe
      ref={frame}
      src={src}
      title="SoundCloud player"
      allow="autoplay"
      className={className ?? 'size-full'}
    />
  );
}
