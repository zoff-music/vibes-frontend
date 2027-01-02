import { createRoomSuggestionsRequest } from '@vibes/api';
import { tvApiV3 } from '@/lib/api';

export const loadRoomSuggestions = createRoomSuggestionsRequest(tvApiV3);
