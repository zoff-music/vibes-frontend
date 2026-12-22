import { createApiClient } from '@vibes/api';

// Keep the isolated embed session even when a host suppresses the Referer.
export const embedApi = createApiClient({ 'X-Zoff-Embed': 'true' });
