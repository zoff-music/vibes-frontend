import type { Providers, RoomType } from '@vibes/models';
import { DEFAULT_ROOM_SETTINGS } from '@vibes/shared';
import type { TargetedEvent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { createRoom, readSources } from '../requests/createRoom';
import { navigate } from '../utils/navigation';
import { useRoomName } from './useRoomName';

export function useCreateRoom(params: URLSearchParams) {
  const roomType: RoomType = params.get('type') === 'watch' ? 'WATCH' : 'MUSIC';
  const roomName = useRoomName(params.get('name') ?? '');
  const { name, reserve } = roomName;
  const [providers, setProviders] = useState<Providers>([]);
  const [mode, setMode] = useState<'server' | 'host'>('server');
  const [password, setPassword] = useState('');
  const [settings, setSettings] = useState(DEFAULT_ROOM_SETTINGS);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<'idle' | 'checking' | 'creating'>('idle');
  const [wobblePassword, setWobblePassword] = useState(false);
  const passwordRef = useRef<HTMLDivElement>(null);
  const creation = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void readSources(controller.signal).then((sources) => {
      if (!controller.signal.aborted) setProviders(sources);
    });
    return () => {
      controller.abort();
      creation.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!wobblePassword) return;
    const timer = window.setTimeout(() => setWobblePassword(false), 600);
    return () => window.clearTimeout(timer);
  }, [wobblePassword]);

  const available = providers.filter(
    (source) => roomType === 'MUSIC' || source === 'youtube',
  );
  const enabled = settings.enabledSources.filter((source) =>
    available.includes(source),
  );
  const enabledSources =
    roomType === 'WATCH' || !enabled.length ? ['youtube' as const] : enabled;

  function updateSetting<K extends keyof typeof settings>(
    key: K,
    value: (typeof settings)[K],
  ) {
    setSettings((previous) => ({ ...previous, [key]: value }));
  }
  function handlePasswordChange(event: TargetedEvent<HTMLInputElement>) {
    const next = event.currentTarget.value;
    setPassword(next);
    if (!next)
      setSettings((current) => ({
        ...current,
        public: false,
        onlyAdminAddPlaylistItems: false,
      }));
  }
  async function handleCreate(event: TargetedEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || phase !== 'idle') return;
    if ((settings.onlyAdminAddPlaylistItems || settings.public) && !password) {
      setError('Set an admin password first.');
      return;
    }
    setError(null);
    const controller = new AbortController();
    creation.current = controller;
    setPhase('checking');
    const checked = await reserve(trimmed);
    if (controller.signal.aborted) return;
    if (checked?.status !== 'available') {
      setError(checked?.message ?? null);
      setPhase('idle');
      return;
    }
    setPhase('creating');
    const result = await createRoom(
      {
        name: trimmed,
        mode,
        roomType,
        ...(password && { password }),
        reservationToken: checked.reservation.token,
        settings: { ...settings, enabledSources },
      },
      controller.signal,
    );
    if (controller.signal.aborted) return;
    setPhase('idle');
    if (result.id)
      navigate(`/${encodeURIComponent(result.id)}`, { replace: true });
    else setError(result.error ?? 'Could not create a room.');
  }
  return {
    ...roomName,
    roomType,
    available,
    mode,
    setMode,
    password,
    settings: { ...settings, enabledSources },
    error,
    isWaitingToCreate: phase === 'checking',
    isLoading: phase === 'creating',
    isCreating: phase !== 'idle',
    wobblePassword,
    setWobblePassword,
    passwordRef,
    handleCreate,
    updateSetting,
    handlePasswordChange,
    handleGenerateName: () => void reserve(''),
    handlePublicRoomChange: (checked: boolean) =>
      updateSetting('public', Boolean(password) && checked),
  };
}
