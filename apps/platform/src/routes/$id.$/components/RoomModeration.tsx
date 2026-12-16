import { useFetcher } from '@kasperrt/smolter/preact';
import type { ModerationRequest, RoomRestriction } from '@vibes/models';
import {
  canModerateListener,
  restrictionLabel,
  useRoomStore,
} from '@vibes/shared';
import { Button, CloseIcon, IconButton } from '@vibes/ui/web';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/compat';
import type { RoomActionData } from '../utils/actions/clientAction';

type Action = ModerationRequest['action'];

const actions = {
  timeout: {
    label: 'Time out',
    description: 'Pause participation for 5 minutes.',
    confirmation:
      'Participation pauses for 5 minutes. They can keep listening.',
  },
  ban: {
    label: 'Ban',
    description: 'Lasts until a room admin unbans them.',
    confirmation:
      'Participation stays blocked until a room admin unbans them. They can keep listening.',
  },
  unban: {
    label: 'Unban',
    description: 'Restore participation in this room.',
    confirmation: 'They can participate in this room again.',
  },
} satisfies Record<
  Action,
  { label: string; description: string; confirmation: string }
>;

interface Props {
  roomId: string;
  canModerate: boolean;
  now: number;
  target: { userId: string; name: string; trigger: HTMLButtonElement };
  restriction?: RoomRestriction;
  onClose: () => void;
}

export function RoomModeration({
  roomId,
  canModerate: hasPermission,
  now,
  target,
  restriction,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const menu = dialog.current;
    if (!menu) return;
    const row = target.trigger.closest('[data-room-member]');
    const anchor = row ?? target.trigger;
    const position = () => {
      const bounds = anchor.getBoundingClientRect();
      if (row) menu.style.width = `${bounds.width}px`;
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const top =
        bounds.bottom + 5 + menu.offsetHeight <= height - 8
          ? bounds.bottom + 5
          : bounds.top - menu.offsetHeight - 5;
      menu.style.left = `${Math.max(8, Math.min(bounds.left, width - menu.offsetWidth - 8))}px`;
      menu.style.top = `${Math.max(8, Math.min(top, height - menu.offsetHeight - 8))}px`;
    };
    menu.showModal();
    position();
    menu.focus({ preventScroll: true });
    const observer = new ResizeObserver(position);
    observer.observe(menu);
    observer.observe(anchor);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      menu.close();
      target.trigger.focus({ preventScroll: true });
    };
  }, [target]);

  const self = useRoomStore((state) => state.userId === target.userId);
  const member = useRoomStore((state) =>
    state.room?.id === roomId
      ? state.members?.members.find((item) => item.userId === target.userId)
      : undefined,
  );
  const roles = [
    member?.isModerator && 'Moderator',
    member?.isAdmin && !member.isModerator && 'Room admin',
    member?.isHost && 'Room host',
  ].filter(Boolean);
  const status = restrictionLabel(restriction, now);
  const details = [self && 'You', roles.join(' · ') || 'Room listener', status]
    .filter(Boolean)
    .join(' · ');
  const banned = restriction?.action === 'ban';
  const canModerate = hasPermission && canModerateListener(member, restriction);
  const allowed = { timeout: !status, ban: !banned, unban: banned };
  const [choice, setChoice] = useState<Action | null>(null);
  const confirming = canModerate && choice && allowed[choice] ? choice : null;
  const cancelButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (confirming) cancelButton.current?.focus({ preventScroll: true });
    else dialog.current?.focus({ preventScroll: true });
  }, [confirming]);
  const fetcher = useFetcher<RoomActionData>();
  const busy = fetcher.state !== 'idle';
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    if (submitted && !busy && fetcher.data && !fetcher.data.error) onClose();
  }, [submitted, busy, fetcher.data, onClose]);
  const moderate = (action: Action) => {
    setSubmitted(true);
    void fetcher.submit(
      { intent: 'moderate', moderation: { action, userId: target.userId } },
      {
        action: `/${encodeURIComponent(roomId)}`,
        method: 'post',
        encType: 'application/json',
      },
    );
  };
  return (
    <dialog
      ref={dialog}
      aria-label={`Listener details for ${target.name}`}
      className="bg-theme-surface text-theme border-theme fixed inset-auto m-0 max-h-[calc(100dvh-1rem)] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl border p-4 shadow-2xl outline-none backdrop:bg-transparent"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            onClose();
        }
      }}
    >
      {!canModerate && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-theme-muted text-sm">{details}</span>
          <IconButton aria-label="Close listener details" onClick={onClose}>
            <CloseIcon className="h-4 w-4" />
          </IconButton>
        </div>
      )}
      {canModerate && !confirming && (
        <>
          {status && (
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold wrap-anywhere">{target.name}</p>
                <p className="text-theme-muted text-sm">{status}</p>
              </div>
              <IconButton aria-label="Close listener details" onClick={onClose}>
                <CloseIcon className="h-4 w-4" />
              </IconButton>
            </div>
          )}
          {(['timeout', 'ban', 'unban'] as const)
            .filter((action) => allowed[action])
            .map((action) => (
              <div
                key={action}
                className="border-theme flex items-center justify-between gap-2 border-b py-1.5 first:pt-0 last:border-b-0 last:pb-0"
              >
                <div>
                  <p className="font-bold">{actions[action].label}</p>
                  <p className="text-theme-muted text-sm">
                    {actions[action].description}
                  </p>
                </div>
                <Button
                  className="min-h-11 shrink-0"
                  size="small"
                  variant={action === 'ban' ? 'destructive' : 'tertiary'}
                  disabled={busy}
                  onClick={() => setChoice(action)}
                >
                  {actions[action].label}
                </Button>
              </div>
            ))}
        </>
      )}
      {confirming && (
        <div className="space-y-2">
          <p className="text-lg font-bold wrap-anywhere">
            {actions[confirming].label} {target.name}?
          </p>
          <p>{actions[confirming].confirmation}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              ref={cancelButton}
              className="min-h-11"
              size="small"
              variant="tertiary"
              disabled={busy}
              onClick={() => setChoice(null)}
            >
              Cancel
            </Button>
            <Button
              className="min-h-11"
              size="small"
              variant={confirming === 'ban' ? 'destructive' : 'secondary'}
              disabled={busy}
              onClick={() => moderate(confirming)}
            >
              {confirming === 'ban'
                ? 'Ban participation'
                : actions[confirming].label}
            </Button>
          </div>
        </div>
      )}
      {fetcher.data?.error && (
        <p className="text-error mt-2 text-sm" role="alert">
          {fetcher.data.error}
        </p>
      )}
    </dialog>
  );
}
