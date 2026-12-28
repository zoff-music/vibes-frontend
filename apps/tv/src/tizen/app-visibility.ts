export function isAppVisible() {
  return document.visibilityState === 'visible';
}

export function subscribeToAppVisibility(onChange: (visible: boolean) => void) {
  const handleVisibilityChange = () => onChange(isAppVisible());
  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () =>
    document.removeEventListener('visibilitychange', handleVisibilityChange);
}
