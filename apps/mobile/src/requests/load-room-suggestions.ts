import { createRoomSuggestionsRequest } from '@vibes/api';
import { mobileApiV3 } from '@/lib/api';

export const loadRoomSuggestions = createRoomSuggestionsRequest(mobileApiV3);
