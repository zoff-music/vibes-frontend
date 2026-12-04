import { isSourceType } from '@vibes/models';
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from 'preact/compat';
import { getProviderDisplayName } from '../../../shared';
import { ExternalLinkIcon, PlusIcon, VoteIcon } from '../../icons';

interface PlaylistItemContextMenusProps {
  children: ReactNode;
  action: 'vote' | 'add';
  label: string;
}

interface OpenMenu {
  trigger: HTMLButtonElement;
  providerLink: HTMLAnchorElement | null;
  x: number;
  y: number;
}

// Delegate to the mounted row controls so virtualized lists need only one menu
// and both entry points use the same pending state and provider destination.
export function PlaylistItemContextMenus({
  children,
  action,
  label,
}: PlaylistItemContextMenusProps) {
  const [open, setOpen] = useState<OpenMenu | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const show = (
    event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>,
    point?: { x: number; y: number },
  ) => {
    const target = event.target;
    if (
      !(target instanceof Element) ||
      !('showPopover' in HTMLElement.prototype)
    )
      return;
    // Preserve the browser's link menu and the admin removal button.
    const control = target.closest('a, button');
    if (control && !control.hasAttribute('data-playlist-action')) return;
    const row = target.closest('[data-playlist-item]');
    const trigger = row?.querySelector<HTMLButtonElement>(
      'button[data-playlist-action]',
    );
    if (!trigger || !row) return;
    const providerLink = row.querySelector<HTMLAnchorElement>(
      'a[data-provider-clearspace]',
    );
    if (trigger.disabled && !providerLink) return;

    event.preventDefault();
    const bounds = trigger.getBoundingClientRect();
    setOpen({
      trigger,
      providerLink,
      x: point?.x ?? bounds.left + 8,
      y: point?.y ?? bounds.bottom,
    });
  };

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!open || !menu) return;
    menu.showPopover();
    const gap = 6;
    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(gap, Math.min(open.x, document.documentElement.clientWidth - width - gap))}px`;
    menu.style.top = `${Math.max(gap, Math.min(open.y, window.innerHeight - height - gap))}px`;
    menu
      .querySelector<HTMLButtonElement>('button:enabled')
      ?.focus({ preventScroll: true });

    const dismiss = () => setOpen(null);
    const outside = (event: Event) => {
      if (event.target instanceof Node && !menu.contains(event.target))
        dismiss();
    };
    const observer = new MutationObserver(() => {
      if (
        !open.trigger.isConnected ||
        open.trigger.disabled ||
        (open.providerLink && !open.providerLink.isConnected)
      )
        dismiss();
    });
    const scope = menu.parentElement;
    if (scope)
      observer.observe(scope, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['disabled', 'href'],
      });
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', outside, true);
    return () => {
      observer.disconnect();
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('scroll', outside, true);
    };
  }, [open]);

  const closeToTrigger = () => {
    open?.trigger.focus({ preventScroll: true });
    setOpen(null);
  };

  const handleMenuKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
      }
      closeToTrigger();
      return;
    }
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'),
    );
    const index =
      event.target instanceof HTMLButtonElement
        ? items.indexOf(event.target)
        : -1;
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = (index + 1) % items.length;
        break;
      case 'ArrowUp':
        next = (index + items.length - 1) % items.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    items[next]?.focus();
  };

  const source = open?.providerLink?.dataset.providerClearspace;
  const PrimaryIcon = action === 'vote' ? VoteIcon : PlusIcon;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: delegate shortcuts from the existing row buttons while keeping their list and tab semantics.
    <div
      role="presentation"
      className="contents"
      onContextMenu={(event) =>
        show(
          event,
          event.clientX || event.clientY
            ? { x: event.clientX, y: event.clientY }
            : undefined,
        )
      }
      onKeyDown={(event) => {
        if (
          event.key === 'ContextMenu' ||
          (event.shiftKey && event.key === 'F10')
        )
          show(event);
      }}
    >
      {children}
      {open && (
        <div
          popover="manual"
          ref={menuRef}
          role="menu"
          aria-label={open.trigger.getAttribute('aria-label') || label}
          onKeyDown={handleMenuKey}
          className="border-theme bg-theme-surface font-body text-theme fixed inset-auto m-0 max-w-[calc(100vw-12px)] min-w-44 rounded-2xl border p-1.5 text-sm shadow-2xl"
        >
          <button
            role="menuitem"
            type="button"
            tabIndex={-1}
            disabled={open.trigger.disabled}
            className={itemClass}
            onClick={() => {
              closeToTrigger();
              open.trigger.click();
            }}
          >
            <PrimaryIcon className="h-4 w-4" />
            {label}
          </button>
          {open.providerLink && source && isSourceType(source) && (
            <button
              role="menuitem"
              type="button"
              tabIndex={-1}
              className={itemClass}
              onClick={() => {
                closeToTrigger();
                open.providerLink?.click();
              }}
            >
              <ExternalLinkIcon className="h-4 w-4" />
              Open on {getProviderDisplayName(source)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const itemClass =
  'flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-theme hover:bg-theme focus-visible:bg-theme focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-secondary disabled:cursor-wait disabled:opacity-50';
