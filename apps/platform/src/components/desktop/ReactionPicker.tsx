import { classNames } from '@vibes/shared';
import { findPickerEmoji } from '@vibes/ui/shared/emoji-picker';
import { CloseIcon } from '@vibes/ui/web';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/compat';
import { textField } from './controls';
import { focusRing, toolButton } from './desktopStyles';

interface ReactionPickerProps {
  trigger: HTMLButtonElement;
  selected: string | null;
  onChoose: (emoji: string) => void;
  onClose: () => void;
}

const batchSize = 84;

export function ReactionPicker({
  trigger,
  selected,
  onChoose,
  onClose,
}: ReactionPickerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(batchSize);
  const grid = useRef<HTMLDivElement>(null);
  const results = useMemo(() => findPickerEmoji(query), [query]);

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (!panel) return;
    panel.showModal();
    const position = () => {
      const anchor = trigger.getBoundingClientRect();
      const gap = 6;
      const below = anchor.bottom + gap;
      const top =
        below + panel.offsetHeight <= window.innerHeight
          ? below
          : anchor.top - gap - panel.offsetHeight;
      panel.style.left = `${Math.max(gap, Math.min(anchor.left, window.innerWidth - panel.offsetWidth - gap))}px`;
      panel.style.top = `${Math.max(gap, Math.min(top, window.innerHeight - panel.offsetHeight - gap))}px`;
    };
    position();
    window.addEventListener('resize', position);
    return () => {
      window.removeEventListener('resize', position);
      panel.close();
      trigger.focus({ preventScroll: true });
    };
  }, [trigger]);

  return (
    <dialog
      ref={dialog}
      aria-label="Choose an emoji"
      className="bg-theme-elevated border-theme text-theme fixed inset-auto m-0 w-80 max-w-[calc(100vw-1rem)] rounded-xl border p-3 shadow-xl backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose();
      }}
    >
      <div className="mb-2 flex items-center gap-2">
        <input
          className={textField}
          type="search"
          aria-label="Search emoji"
          placeholder="Search emoji"
          value={query}
          onInput={(event) => {
            setQuery(event.currentTarget.value);
            setLimit(batchSize);
            if (grid.current) grid.current.scrollTop = 0;
          }}
        />
        <button
          type="button"
          aria-label="Close emoji picker"
          className={toolButton}
          onClick={onClose}
        >
          <CloseIcon className="size-3.5" />
        </button>
      </div>
      <div
        ref={grid}
        className="grid h-48 grid-cols-7 content-start gap-0.5 overflow-y-auto overscroll-contain p-0.5"
        onScroll={(event) => {
          const { scrollTop, clientHeight, scrollHeight } = event.currentTarget;
          if (
            limit < results.length &&
            scrollHeight - scrollTop - clientHeight < 80
          )
            setLimit(limit + batchSize);
        }}
      >
        {results.slice(0, limit).map(({ emoji, label }) => (
          <button
            type="button"
            key={emoji}
            aria-label={label}
            aria-pressed={selected === emoji}
            title={label}
            onClick={() => onChoose(emoji)}
            className={classNames(
              'hover:bg-theme-hover aria-pressed:bg-primary/15 rounded-md text-2xl leading-9',
              focusRing,
            )}
          >
            {emoji}
          </button>
        ))}
        {!results.length && (
          <span
            role="status"
            className="text-theme-muted text-ui col-span-7 pt-3 text-center"
          >
            No matching emoji
          </span>
        )}
      </div>
    </dialog>
  );
}
