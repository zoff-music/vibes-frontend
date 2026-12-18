export function isDeviceSettingsOpen(url: URL) {
  return url.searchParams.get('settings') === 'device';
}

export function deviceSettingsHref(url: URL, open: boolean) {
  const next = new URL(url);
  if (open) next.searchParams.set('settings', 'device');
  else next.searchParams.delete('settings');
  return `${next.pathname}${next.search}${next.hash}`;
}
