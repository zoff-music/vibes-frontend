import type { PublicRoomResultV3 } from '@vibes/models';
import { useRequest } from '@vibes/shared/use-request';
import { useRef, useState } from 'react';
import { loadPublicRooms } from '@/requests/load-public-rooms';
import type { TvRoomTypeFilter } from '@/utils/recent-rooms';

export function useRoomBrowser(roomType: TvRoomTypeFilter) {
  const [, fetcherLoad] = useRequest(loadPublicRooms);
  const [result, setResult] = useState<PublicRoomResultV3 | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  const load = async (from: number, search: string) => {
    const id = ++requestId.current;
    setResult(null);
    setLoading(true);
    setError('');
    const response = await fetcherLoad({
      params: {
        from: String(from),
        q: search,
        ...(roomType !== 'ALL' && { roomType }),
      },
    });

    if (id !== requestId.current) return;

    setResult(response.data);
    setError(response.error);
    setLoading(false);
  };
  return [{ result, error, loading }, load] as const;
}
