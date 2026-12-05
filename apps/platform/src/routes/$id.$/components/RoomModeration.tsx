import { useFetcher } from '@kasperrt/smolter/preact';
import type { ModerationRequest, RoomRestriction } from '@vibes/models';
import { getEstimatedServerTimeMs, restrictionLabel } from '@vibes/shared';
import { Button } from '@vibes/ui/web';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/compat';
import type { RoomActionData } from '../utils/actions/clientAction';

interface Props {
  roomId: string;
  canModerate: boolean;
  target: { userId: string; name: string; trigger: HTMLButtonElement };
  restriction?: RoomRestriction;
  onClose: () => void;
}

export function RoomModeration({
  roomId,
  canModerate,
  target,
  restriction,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const menu = dialog.current;
    if (!menu) return;
    menu.showModal();
    const bounds = target.trigger.getBoundingClientRect();
    const margin = 8;
    menu.style.left = `${Math.max(margin, Math.min(bounds.left, document.documentElement.clientWidth - menu.offsetWidth - margin))}px`;
    menu.style.top = `${Math.max(margin, Math.min(bounds.bottom + 4, window.innerHeight - menu.offsetHeight - margin))}px`;
    return () => {
      menu.close();
      target.trigger.focus({ preventScroll: true });
    };
  }, [target]);
  const fetcher = useFetcher<RoomActionData>();
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    if (
      submitted &&
      fetcher.state === 'idle' &&
      fetcher.data &&
      !fetcher.data.error
    )
      onClose();
  }, [submitted, fetcher.state, fetcher.data, onClose]);
  const moderate = (action: ModerationRequest['action']) => {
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
      aria-labelledby="moderate-listener"
      className="bg-theme-surface text-theme border-theme fixed inset-auto m-0 max-w-full rounded-xl border p-3 shadow-2xl backdrop:bg-transparent"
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
      <h2 id="moderate-listener" className="text-xl font-bold">
        {target.name}
      </h2>
      <div className="mt-4 flex flex-col gap-2">
        {canModerate && restriction?.action === 'ban' && (
          <Button
            disabled={fetcher.state !== 'idle'}
            onClick={() => moderate('unban')}
          >
            Unban listener
          </Button>
        )}
        {canModerate && restriction?.action !== 'ban' && (
          <>
            <Button
              disabled={
                fetcher.state !== 'idle' ||
                (restriction?.expiresAt ?? 0) > getEstimatedServerTimeMs()
              }
              onClick={() => moderate('timeout')}
            >
              Time out for 5 minutes
            </Button>
            <Button
              disabled={fetcher.state !== 'idle'}
              onClick={() => moderate('ban')}
            >
              Ban from participating
            </Button>
          </>
        )}
        {fetcher.data?.error && <p role="alert">{fetcher.data.error}</p>}
        {!canModerate && (
          <p className="text-theme-muted">
            {restrictionLabel(restriction, getEstimatedServerTimeMs()) ||
              'Room listener'}
          </p>
        )}
        <Button onClick={onClose}>Close</Button>
      </div>
    </dialog>
  );
}
