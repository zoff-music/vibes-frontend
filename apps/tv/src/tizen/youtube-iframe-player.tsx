import { TV_PLAYER_PATH } from '@vibes/shared/tv-player';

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
  const startSeconds = Math.min(
    86_400,
    Math.max(0, Math.floor(positionMs / millisecondsPerSecond)),
  );
  const parameters = new URLSearchParams({
    autoplay: isPlaying ? '1' : '0',
    video: sourceId,
    start: String(startSeconds),
  });
  const playerUrl =
    import.meta.env.VITE_TV_PLAYER_URL ?? `https://zoff.me${TV_PLAYER_PATH}`;
  const source = `${playerUrl}?${parameters.toString()}`;

  return (
    <iframe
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
