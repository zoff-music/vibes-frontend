import { createRoomPageRequest } from '@vibes/api';
import { getRequestErrorMessage, mobileApi, mobileApiV3 } from '@/lib/api';

export const loadRoomPage = createRoomPageRequest(
  mobileApiV3,
  mobileApi,
  getRequestErrorMessage,
);
