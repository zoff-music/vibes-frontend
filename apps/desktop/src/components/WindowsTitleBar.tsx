import { classNames, safeWrapAsync } from '@vibes/shared';
import { ChevronDownIcon, SiteBrand } from '@vibes/ui/web';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/compat';
import { desktopBridge, type WindowsTitleBar } from '../utils/desktopBridge';
import { focusRing, toolIdle } from '../utils/desktopStyles';

/** Leave the system frame in place if the desktop menu can't be installed. */
export function useWindowsTitleBar() {
  const [bar, setBar] = useState(() => desktopBridge()?.titleBar ?? null);
  useLayoutEffect(() => {
    if (!bar) return;
    void safeWrapAsync(bar.install()).then(([error]) => {
      if (error) setBar(null);
    });
  }, [bar]);
  return bar;
}

interface TitleBarProps {
  bar: WindowsTitleBar;
}

export function WindowsAppMenu({ bar }: TitleBarProps) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if (
        event.key !== 'F10' ||
        event.altKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.metaKey ||
        event.repeat ||
        event.defaultPrevented
      )
        return;
      event.preventDefault();
      button.current?.click();
    };
    window.addEventListener('keydown', open);
    return () => window.removeEventListener('keydown', open);
  }, []);

  return (
    <button
      ref={button}
      type="button"
      aria-label="Zoff menu"
      aria-haspopup="menu"
      aria-keyshortcuts="F10"
      title="Zoff menu (F10)"
      className={classNames(
        'desktop-brand hover:bg-theme-hover inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-1.5 transition-colors',
        focusRing,
        toolIdle,
      )}
      onClick={(event) => {
        const { left, bottom } = event.currentTarget.getBoundingClientRect();
        void safeWrapAsync(bar.popup({ x: left, y: bottom + 4 }));
      }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowDown') return;
        event.preventDefault();
        event.currentTarget.click();
      }}
    >
      <SiteBrand />
      <ChevronDownIcon className="size-3" />
    </button>
  );
}

const captionButton = classNames(
  'inline-flex h-full items-center justify-center transition-colors focus-visible:ring-inset',
  focusRing,
);

/** Keep the caption buttons above modal backdrops, as on a native frame. */
export function WindowsCaptionButtons({ bar }: TitleBarProps) {
  const [maximized, setMaximized] = useState(false);
  useEffect(() => {
    let revision = 0;
    let timer = 0;
    // Snapping, double-clicking and system shortcuts can all change the state.
    // Query it once after resizing settles, never on every frame of a drag.
    const sync = async () => {
      const current = ++revision;
      const [, value] = await safeWrapAsync(bar.isMaximized());
      if (current === revision && value !== null) setMaximized(value);
    };
    const resized = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(sync, 80);
    };
    void sync();
    window.addEventListener('resize', resized);
    return () => {
      revision++;
      window.clearTimeout(timer);
      window.removeEventListener('resize', resized);
    };
  }, [bar]);

  const zoomLabel = maximized ? 'Restore down' : 'Maximize';
  return (
    <fieldset
      aria-label="Window controls"
      className="text-theme fixed top-0 right-0 z-60 grid h-[calc(3.25rem-1px)] w-34.5 grid-cols-3 [app-region:no-drag]"
    >
      <button
        type="button"
        aria-label="Minimize"
        title="Minimize and keep playing"
        className={classNames(captionButton, 'hover:bg-theme-hover')}
        onClick={() => void safeWrapAsync(bar.minimize())}
      >
        <svg
          aria-hidden="true"
          className="size-3"
          viewBox="0 0 12 12"
          stroke="currentColor"
        >
          <path d="M1 6.5h10" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={zoomLabel}
        title={zoomLabel}
        className={classNames(captionButton, 'hover:bg-theme-hover')}
        onClick={() => void safeWrapAsync(bar.toggleMaximize())}
      >
        <svg
          aria-hidden="true"
          className="size-3"
          viewBox="0 0 12 12"
          stroke="currentColor"
          fill="none"
        >
          {maximized && <path d="M3.5 3.5v-2h7v7h-2m-7-5h7v7h-7z" />}
          {!maximized && <rect x="1.5" y="1.5" width="9" height="9" rx="0.5" />}
        </svg>
      </button>
      <button
        type="button"
        aria-label="Quit Zoff"
        title="Quit Zoff (Alt+F4)"
        className={classNames(
          captionButton,
          'hover:bg-[#c42b1c] hover:text-white active:bg-[#a52216]',
        )}
        onClick={() => void safeWrapAsync(bar.close())}
      >
        <svg
          aria-hidden="true"
          className="size-3"
          viewBox="0 0 12 12"
          stroke="currentColor"
        >
          <path d="m1 1 10 10M11 1 1 11" />
        </svg>
      </button>
    </fieldset>
  );
}
