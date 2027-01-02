import { classNames, restrictionLabel, useRoomStore } from '@vibes/shared';
import { chatNameColor } from '../../chat';
import { CrownIcon, RemoteIcon } from '../../icons';

interface RoomMembersProps {
  roomId: string;
  now: number;
  onName?: (userId: string, name: string, trigger: HTMLButtonElement) => void;
}

export function RoomMembers({ roomId, now, onName }: RoomMembersProps) {
  const presence = useRoomStore((state) =>
    state.room?.id === roomId ? state.members : null,
  );
  const userId = useRoomStore((state) => state.userId);
  const members = [...(presence?.members ?? [])].sort(
    (left, right) =>
      Number(right.userId === userId) - Number(left.userId === userId),
  );

  for (const item of presence?.restrictions ?? []) {
    if (
      restrictionLabel(item, now) &&
      !members.some((member) => member.userId === item.userId)
    )
      members.push({
        name: item.name,
        userId: item.userId,
        isHost: false,
        isAdmin: false,
        isModerator: false,
      });
  }
  return (
    <section
      aria-label="People in this room"
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl"
    >
      {!presence && (
        <p role="status" className="text-theme-muted px-3 py-2 text-sm">
          Connecting to room members…
        </p>
      )}
      {presence && members.length === 0 && (
        <p className="text-theme-muted px-3 py-2 text-sm">
          No listeners connected.
        </p>
      )}
      {presence && (
        <ul className="space-y-1">
          {members.map((member) => (
            <li
              data-room-member
              key={member.userId}
              className="border-theme bg-theme-surface text-theme relative flex min-h-11 min-w-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-sm"
            >
              {(member.isAdmin || member.isModerator) && (
                <span
                  title={member.isModerator ? 'Moderator' : 'Room admin'}
                  className={classNames(
                    'shrink-0',
                    member.isModerator
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-primary',
                  )}
                >
                  <CrownIcon aria-hidden="true" className="h-4 w-4" />
                  <span className="sr-only">
                    {member.isModerator ? 'Moderator' : 'Room admin'}
                  </span>
                </span>
              )}
              {member.isHost && (
                <span
                  title="Room host"
                  className="dark:text-secondary shrink-0 text-cyan-700"
                >
                  <RemoteIcon aria-hidden="true" className="h-4 w-4" />
                  <span className="sr-only">Room host</span>
                </span>
              )}
              <span
                className={classNames(
                  'wrap-anywhere min-w-0 flex-1',
                  chatNameColor(member.userId),
                )}
              >
                {onName && (
                  <button
                    type="button"
                    className="max-w-full cursor-pointer rounded-sm text-left font-bold before:absolute before:inset-0 focus-visible:outline-2"
                    onClick={(event) =>
                      onName(member.userId, member.name, event.currentTarget)
                    }
                    onContextMenu={(event) => {
                      event.preventDefault();
                      onName(member.userId, member.name, event.currentTarget);
                    }}
                  >
                    {member.name}
                  </button>
                )}
                {!onName && member.name}
              </span>
              <span className="text-xs font-bold text-amber-700 empty:hidden dark:text-amber-300">
                {restrictionLabel(
                  presence.restrictions?.find(
                    (item) => item.userId === member.userId,
                  ),
                  now,
                )}
              </span>
              {member.userId === userId && (
                <span className="text-theme-muted text-xs">You</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {presence && presence.castReceivers > 0 && (
        <p className="text-theme-muted px-3 py-2 text-sm">
          {presence.castReceivers} Cast{' '}
          {presence.castReceivers === 1 ? 'receiver' : 'receivers'}
        </p>
      )}
    </section>
  );
}
