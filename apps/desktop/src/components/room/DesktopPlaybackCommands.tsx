import type { DesktopPlaybackCommandsOptions } from '@vibes/ui/web/room';
import { useDesktopPlaybackCommands } from '../../hooks/useDesktopPlaybackCommands';

export function DesktopPlaybackCommands({
  ...commands
}: DesktopPlaybackCommandsOptions) {
  useDesktopPlaybackCommands(commands);
  return null;
}
