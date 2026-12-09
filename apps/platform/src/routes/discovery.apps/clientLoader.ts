import { detectSystem } from '../../utils/system';

export function clientLoader() {
  return { system: detectSystem(navigator.userAgent) };
}
