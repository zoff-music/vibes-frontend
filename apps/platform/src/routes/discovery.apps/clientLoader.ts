import { detectSystem } from '@vibes/shared/system';

export function clientLoader() {
  return { system: detectSystem(navigator.userAgent) };
}
