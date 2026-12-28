export const listenerPageSize = 15;

export function listenerPageUrl(from: number) {
  return from > 0
    ? `/admin/users/listeners?from=${from}`
    : '/admin/users/listeners';
}
