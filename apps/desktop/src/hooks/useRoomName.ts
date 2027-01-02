import type { RoomNameReservation } from '@vibes/models';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { reserveName } from '../requests/createRoom';

type Availability =
  Awaited<ReturnType<typeof reserveName>> | { status: 'checking' | 'idle' };

interface Reservation {
  name: string;
  request: Promise<Awaited<ReturnType<typeof reserveName>> | null>;
  controller: AbortController;
}

export function useRoomName(initial: string) {
  const [name, updateName] = useState(initial);
  const [state, setState] = useState<Availability>({ status: 'idle' });
  const [isGeneratingName, setGenerating] = useState(false);
  const pending = useRef<Reservation | null>(null);
  const saved = useRef<{
    name: string;
    reservation: RoomNameReservation;
  } | null>(null);
  const trimmed = name.trim();
  const cancel = useCallback(() => {
    pending.current?.controller.abort();
    pending.current = null;
  }, []);
  useEffect(() => cancel, [cancel]);
  const setName = (value: string) => {
    if (value.trim() === trimmed && !isGeneratingName) {
      updateName(value);
      return;
    }
    cancel();
    setGenerating(false);
    setState({ status: value.trim() ? 'checking' : 'idle' });
    updateName(value);
  };
  // Submitting while a check is running reuses the same reservation.
  const reserve = useCallback(
    (value: string) => {
      if (pending.current?.name === value) return pending.current.request;
      cancel();
      const current = saved.current;
      if (
        current?.name === value &&
        Date.parse(current.reservation.expiresAt) > Date.now()
      ) {
        const result = {
          status: 'available' as const,
          reservation: current.reservation,
        };
        setState(result);
        return Promise.resolve(result);
      }
      const controller = new AbortController();
      setState({ status: 'checking' });
      setGenerating(!value);
      const request = reserveName(value, controller.signal).then((result) => {
        if (controller.signal.aborted) return null;
        pending.current = null;
        setGenerating(false);
        setState(result);
        if (result.status === 'available') {
          const name = value || result.reservation.name;
          saved.current = { name, reservation: result.reservation };
          if (!value) updateName(name);
        }
        return result;
      });
      pending.current = { name: value, controller, request };
      return request;
    },
    [cancel],
  );
  useEffect(() => {
    if (!trimmed || isGeneratingName) return;
    const timer = window.setTimeout(() => void reserve(trimmed), 500);
    return () => window.clearTimeout(timer);
  }, [trimmed, isGeneratingName, reserve]);
  useEffect(() => {
    if (state.status !== 'available') return;
    const delay = Date.parse(state.reservation.expiresAt) - Date.now();
    const timer = window.setTimeout(
      () => {
        saved.current = null;
        setState({ status: 'idle' });
      },
      Math.max(delay, 0),
    );
    return () => window.clearTimeout(timer);
  }, [state]);
  return {
    name,
    setName,
    reserve,
    isGeneratingName,
    nameAvailability: state.status,
    nameAvailabilityError: 'message' in state ? state.message : null,
  };
}
