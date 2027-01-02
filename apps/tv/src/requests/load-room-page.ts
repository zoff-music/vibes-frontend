import { createRoomPageRequest, getRequestErrorMessage } from '@vibes/api';
import { tvApi, tvApiV3 } from '@/lib/api';

export const loadRoomPage = createRoomPageRequest(
  tvApiV3,
  tvApi,
  getRequestErrorMessage,
);
