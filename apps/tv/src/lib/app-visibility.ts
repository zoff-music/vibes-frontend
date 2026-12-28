import { AppState } from 'react-native';

export function isAppVisible() {
  return (
    AppState.currentState !== 'background' &&
    AppState.currentState !== 'inactive'
  );
}

export function subscribeToAppVisibility(onChange: (visible: boolean) => void) {
  let visible = isAppVisible();
  const subscription = AppState.addEventListener('change', (state) => {
    const active = state === 'active';
    if (visible === active) return;
    visible = active;
    onChange(visible);
  });
  return () => subscription.remove();
}
