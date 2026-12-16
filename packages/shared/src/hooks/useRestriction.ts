import type { RoomMember, RoomRestriction } from '@vibes/models';
import { useEffect, useState } from 'react';
import { getEstimatedServerTimeMs } from '../utils/serverClock';

export function canModerateListener(
  member: RoomMember | undefined,
  restriction: RoomRestriction | undefined,
) {
  if (restriction?.action === 'ban') return true;
  if (!member) return Boolean(restriction);
  return !member.isAdmin && !member.isModerator;
}

export function restrictionLabel(
  restriction: RoomRestriction | undefined,
  now: number,
) {
  if (restriction?.action === 'ban') return 'Banned';
  if (restriction?.action !== 'timeout') return '';
  const seconds = Math.ceil((restriction.expiresAt - now) / 1000);
  if (seconds <= 0) return '';
  return `Timed out · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function useRestrictionClock(restrictions?: RoomRestriction[]) {
  const [now, setNow] = useState(getEstimatedServerTimeMs);
  useEffect(() => {
    const end =
      restrictions?.reduce(
        (latest, item) => Math.max(latest, item.expiresAt),
        0,
      ) ?? 0;
    setNow(getEstimatedServerTimeMs());
    if (end <= getEstimatedServerTimeMs()) return;
    const timer = setInterval(() => {
      const time = getEstimatedServerTimeMs();
      setNow(time);
      if (time >= end) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [restrictions]);
  return now;
}
