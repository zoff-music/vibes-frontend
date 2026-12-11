import type { PlaylistItem } from '@vibes/models';
import { noteCallEnded, showToast, usePlaybackStore } from '@vibes/shared';
import { useEffect, useRef } from 'preact/hooks';
import { useDesktopUiStore } from '../../../stores/desktopUiStore';
import { desktopBridge } from '../../../utils/desktopBridge';

interface DesktopPlaybackCommandsOptions {
  enabled: boolean;
  roomId: string;
  roomName: string | null;
  currentPlaylistItem: PlaylistItem | null;
  isPlaying: boolean;
  canPlay: boolean;
  canSkip: boolean;
  play: () => void;
  pause: () => void;
  skip: () => void;
  volume: number;
  setVolume: (volume: number) => void;
  toggleMuted: () => void;
}

const VOLUME_STEP = 10;

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    Boolean(
      target.closest(
        'input, textarea, select, button, a[href], [contenteditable="true"], [role="slider"]',
      ),
    )
  );
}

/**
 * Desktop playback controls: menu bar and Dock commands, media keys routed by
 * the main process, Space and ⌘ arrow shortcuts, and the now-playing state the
 * main process uses for the Dock menu and the Controls menu.
 */
export function useDesktopPlaybackCommands(
  options: DesktopPlaybackCommandsOptions,
) {
  const latest = useRef(options);
  latest.current = options;
  const {
    enabled,
    roomId,
    roomName,
    currentPlaylistItem,
    isPlaying,
    canPlay,
    canSkip,
  } = options;

  useEffect(() => {
    if (!enabled) return;

    const run = (command: unknown) => {
      const current = latest.current;
      if (command === 'call-ended') noteCallEnded();
      if (command === 'play-pause') {
        if (!current.canPlay) return;
        if (current.isPlaying) current.pause();
        else current.play();
      }
      if (command === 'next' && current.canSkip) current.skip();
      if (
        command === 'next' &&
        !current.canSkip &&
        current.currentPlaylistItem
      ) {
        showToast('Skipping is turned off for you in this room.', 'info');
      }
      if (command === 'previous') {
        showToast('No rewinds here. The next banger awaits.', 'info');
      }
      if (command === 'volume-up') {
        current.setVolume(Math.min(100, current.volume + VOLUME_STEP));
      }
      if (command === 'volume-down') {
        current.setVolume(Math.max(0, current.volume - VOLUME_STEP));
      }
      if (command === 'mute') current.toggleMuted();
      if (typeof command === 'string' && command.startsWith('volume:')) {
        const level = Number(command.slice('volume:'.length));
        if (Number.isFinite(level)) {
          current.setVolume(Math.round(Math.min(100, Math.max(0, level))));
        }
      }
    };

    const onCommand = (event: Event) => run((event as CustomEvent).detail);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isTyping(event.target)) return;
      const command = event.metaKey || event.ctrlKey;
      if (event.key === ' ' && !command && !event.altKey) {
        event.preventDefault();
        run('play-pause');
      } else if (command && event.key === 'ArrowRight') {
        event.preventDefault();
        run('next');
      } else if (command && event.altKey && event.key === 'ArrowDown') {
        event.preventDefault();
        run('mute');
      } else if (command && event.key === 'ArrowUp') {
        event.preventDefault();
        run('volume-up');
      } else if (command && event.key === 'ArrowDown') {
        event.preventDefault();
        run('volume-down');
      }
    };

    window.addEventListener('zoff-command', onCommand);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('zoff-command', onCommand);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [enabled]);

  const title = currentPlaylistItem?.title ?? null;
  const publisher = currentPlaylistItem?.publisher ?? null;
  const thumbnailUrl = currentPlaylistItem?.thumbnailUrl ?? null;
  const durationMs = (currentPlaylistItem?.duration ?? 0) * 1000;
  const { volume } = options;
  // The room's position anchor (play, pause, seek, next song); the tray
  // extrapolates from it while playing, like the transport bar does.
  const positionMs = usePlaybackStore(
    (state) => state.authoritativePlayback.positionMs,
  );
  const positionAt = usePlaybackStore(
    (state) => state.authoritativeClientReferenceTime,
  );
  useEffect(() => {
    if (!enabled) return;
    desktopBridge()?.nowPlaying({
      roomId,
      roomName,
      title,
      publisher,
      thumbnailUrl,
      durationMs,
      positionMs,
      positionAt,
      volume,
      isPlaying,
      canPlay,
      canSkip,
    });
  }, [
    enabled,
    roomId,
    roomName,
    title,
    publisher,
    thumbnailUrl,
    durationMs,
    volume,
    isPlaying,
    canPlay,
    canSkip,
    positionMs,
    positionAt,
  ]);

  useEffect(() => {
    if (!enabled) return;
    return () =>
      desktopBridge()?.nowPlaying({
        roomId: null,
        roomName: null,
        title: null,
        publisher: null,
        thumbnailUrl: null,
        durationMs: 0,
        positionMs: 0,
        positionAt: Date.now(),
        volume: 0,
        isPlaying: false,
        canPlay: false,
        canSkip: false,
      });
  }, [enabled]);

  // "Resume Last Room" (media key, Dock, Controls menu) asks the room to play.
  const resume = useDesktopUiStore((state) => state.resumePlayback);
  useEffect(() => {
    if (!enabled || !resume) return;
    if (isPlaying) {
      useDesktopUiStore.getState().setResumePlayback(false);
      return;
    }
    if (!canPlay) return;
    useDesktopUiStore.getState().setResumePlayback(false);
    latest.current.play();
  }, [enabled, resume, isPlaying, canPlay]);
}
