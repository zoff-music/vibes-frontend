import type { RoomType } from '@vibes/models';
import { classNames } from '@vibes/shared';
import type { SettingsTab } from '../../../shared/settings';
import {
  CircleHalfIcon,
  InfoIcon,
  PlayIcon,
  RemoteIcon,
  SettingsIcon,
  SparklesIcon,
} from '../../icons';
import { LibraryIcon } from '../../icons/LibraryIcon';
import { roomToneText } from '../../roomTone';

export interface SettingsRoom {
  id: string;
  name: string;
  roomType: RoomType;
}

interface SettingsSectionIconProps {
  tab: SettingsTab;
  room: SettingsRoom | null;
}

export function SettingsSectionIcon({ tab, room }: SettingsSectionIconProps) {
  if (tab === 'general') {
    return <SettingsIcon className="size-4 shrink-0" />;
  }
  if (tab === 'appearance') {
    return <CircleHalfIcon className="size-4 shrink-0" />;
  }
  if (tab === 'playback') {
    return <PlayIcon className="size-4 shrink-0 fill-current" />;
  }
  if (tab === 'agents') {
    return <SparklesIcon className="size-4 shrink-0" />;
  }
  if (tab === 'room') {
    return (
      <LibraryIcon
        name={room?.roomType === 'WATCH' ? 'watch' : 'music'}
        className={classNames(
          'size-4 shrink-0',
          room && roomToneText(room.roomType),
        )}
      />
    );
  }
  if (tab === 'remote') {
    return <RemoteIcon className="size-4 shrink-0" />;
  }
  if (tab === 'shortcuts') {
    return <LibraryIcon name="keyboard" className="size-4 shrink-0" />;
  }
  return <InfoIcon className="size-4 shrink-0" />;
}
