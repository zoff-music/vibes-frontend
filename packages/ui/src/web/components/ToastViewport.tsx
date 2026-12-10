import {
  classNames,
  TOAST_EVENT_NAME,
  type ToastEventDetail,
} from '@vibes/shared';
import { useEffect, useRef, useState } from 'preact/compat';
import { Toast } from './Toast';

interface ActiveToast extends ToastEventDetail {
  id: number;
}

interface ToastViewportProps {
  /** Desktop app: smaller toasts above the transport bar. */
  compact?: boolean;
}

export function ToastViewport({ compact = false }: ToastViewportProps) {
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    const handleToast = (event: Event) => {
      const customEvent = event as CustomEvent<ToastEventDetail>;
      const toast = customEvent.detail;

      if (!toast?.message) {
        return;
      }

      setToasts((currentToasts) => {
        if (toast.dedupeKey) {
          const currentToast = currentToasts.find(
            (activeToast) => activeToast.dedupeKey === toast.dedupeKey,
          );

          if (
            currentToast &&
            (currentToast.priority ?? 0) >= (toast.priority ?? 0)
          ) {
            return currentToasts;
          }

          nextId.current += 1;

          return [
            ...currentToasts
              .filter(
                (activeToast) => activeToast.dedupeKey !== toast.dedupeKey,
              )
              .slice(-2),
            { ...toast, id: nextId.current },
          ];
        }

        const isDuplicate = currentToasts.some(
          (currentToast) =>
            currentToast.message === toast.message &&
            currentToast.type === toast.type,
        );

        if (isDuplicate) {
          return currentToasts;
        }

        nextId.current += 1;

        return [...currentToasts.slice(-2), { ...toast, id: nextId.current }];
      });
    };

    window.addEventListener(TOAST_EVENT_NAME, handleToast);

    return () => window.removeEventListener(TOAST_EVENT_NAME, handleToast);
  }, []);

  return (
    <div
      className={classNames(
        'pointer-events-none fixed z-100 flex flex-col',
        compact
          ? 'right-5 bottom-24 items-end gap-2'
          : 'inset-x-4 bottom-6 items-center gap-3 sm:inset-x-auto sm:right-8 sm:bottom-8 sm:items-end',
      )}
    >
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          standalone={false}
          compact={compact}
          {...(toast.duration && { duration: toast.duration })}
          onClose={() =>
            setToasts((currentToasts) =>
              currentToasts.filter(
                (currentToast) => currentToast.id !== toast.id,
              ),
            )
          }
        />
      ))}
    </div>
  );
}
