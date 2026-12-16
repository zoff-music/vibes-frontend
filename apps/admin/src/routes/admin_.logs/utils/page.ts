export const logPageSize = 15;

export function logPageUrl(from: number) {
  return from > 0 ? `/admin/logs?from=${from}` : '/admin/logs';
}
