export const reactionPageSize = 10;

export function reactionPageUrl(platform: string, q: string, from: number) {
  const params = new URLSearchParams();
  if (platform) params.set('platform', platform);
  if (q) params.set('q', q);
  if (from > 0) params.set('from', String(from));
  const search = params.toString();
  return search ? `/admin/reactions?${search}` : '/admin/reactions';
}
