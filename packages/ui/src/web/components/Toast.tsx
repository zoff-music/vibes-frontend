import { classNames, type ToastType } from '@vibes/shared';
import { useEffect, useRef, useState } from 'preact/compat';
import { AlertCircleIcon, CheckIcon, InfoIcon } from '../icons';

interface ToastProps {
  message: string;
  type?: ToastType;
  duration?: number;
  standalone?: boolean;
  /** Desktop app: native-sized type, padding and icons. */
  compact?: boolean;
  onClose: () => void;
}

export const Toast = ({
  message,
  type = 'info',
  duration = 3000,
  standalone = true,
  compact = false,
  onClose,
}: ToastProps) => {
  const [isVisible, setIsVisible] = useState(true);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    let closeTimer: ReturnType<typeof setTimeout> | null = null;
    const timer = setTimeout(() => {
      setIsVisible(false);
      closeTimer = setTimeout(() => onCloseRef.current(), 300);
    }, duration);

    return () => {
      clearTimeout(timer);

      if (closeTimer) {
        clearTimeout(closeTimer);
      }
    };
  }, [duration]);

  const bgColors = {
    success: 'bg-matcha border-matcha/20 text-ink',
    error: 'bg-error border-error/20 text-white',
    info: 'bg-sakura/80 border-sakura text-ink',
    warning: 'border-orange-300 bg-orange-500 text-white',
  };

  const iconSize = compact ? 'size-4' : 'size-5';

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      className={classNames(
        'transform transition-all duration-300',
        standalone && 'fixed bottom-8 left-1/2 z-50 -translate-x-1/2',
        isVisible && 'translate-y-0 opacity-100',
        !isVisible && 'translate-y-4 opacity-0',
      )}
    >
      <div
        className={classNames(
          'flex items-center backdrop-blur-md',
          compact
            ? 'max-w-sm gap-2 rounded-xl border px-3 py-2 shadow-lg'
            : 'gap-3 rounded-2xl border-2 px-6 py-3 shadow-retro',
          bgColors[type],
        )}
      >
        {type === 'success' && (
          <CheckIcon className={classNames('shrink-0', iconSize)} />
        )}
        {type === 'info' && (
          <InfoIcon className={classNames('shrink-0', iconSize)} />
        )}
        {(type === 'error' || type === 'warning') && (
          <AlertCircleIcon className={classNames('shrink-0', iconSize)} />
        )}
        <span
          className={classNames(
            compact
              ? 'text-xs leading-snug font-semibold'
              : 'text-sm font-bold tracking-wide sm:text-base',
          )}
        >
          {message}
        </span>
      </div>
    </div>
  );
};
