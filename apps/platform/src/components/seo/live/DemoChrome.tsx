import { classNames } from '@vibes/shared';
import {
  ArrowLeftIcon,
  CastIcon,
  RemoteIcon,
  SettingsIcon,
  ShareIcon,
} from '@vibes/ui/web';
import { LibraryIcon } from '../../desktop/LibraryIcon';
import { roomTone } from '../../desktop/roomTone';

// Static copies of the live room's chrome, so previews read like the real app.

interface DemoRoomHeaderProps {
  name: string;
  watch?: boolean;
  /** Phone width: cast instead of share and remote. */
  compact?: boolean;
  favourite?: boolean;
  className?: string;
}

export function DemoRoomHeader({
  name,
  watch = false,
  compact = false,
  favourite = false,
  className,
}: DemoRoomHeaderProps) {
  return (
    <div
      inert
      aria-hidden="true"
      className={classNames(
        'border-theme flex h-11 min-w-0 shrink-0 items-center gap-2 border-b bg-[color-mix(in_srgb,var(--theme-bg)_88%,transparent)] px-2.5 sm:h-12 sm:px-3.5',
        className,
      )}
    >
      <span className="text-theme-muted inline-flex size-8 shrink-0 items-center justify-center">
        <ArrowLeftIcon className="size-4" />
      </span>
      <span className="text-theme min-w-0 truncate text-sm font-semibold">
        {name}
      </span>
      <span
        className={classNames(
          'inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
          roomTone(watch ? 'WATCH' : 'MUSIC'),
        )}
      >
        {watch ? 'Watch' : 'Music'}
      </span>
      <LibraryIcon
        name={favourite ? 'favouriteFilled' : 'favourite'}
        className={classNames(
          'size-3.5 shrink-0',
          favourite
            ? 'dark:text-primary-light text-pink-700'
            : 'text-theme-muted',
        )}
      />
      <span className="text-theme-muted ml-auto flex shrink-0 items-center gap-0.5">
        {!compact && (
          <>
            <span className="inline-flex size-8 items-center justify-center">
              <ShareIcon className="size-4" />
            </span>
            <span className="inline-flex size-8 items-center justify-center">
              <RemoteIcon className="size-4" />
            </span>
          </>
        )}
        {compact && (
          <span className="inline-flex size-8 items-center justify-center">
            <CastIcon className="size-4" />
          </span>
        )}
        <span className="inline-flex size-8 items-center justify-center">
          <SettingsIcon className="size-4" />
        </span>
      </span>
    </div>
  );
}

interface DemoTab {
  label: string;
  count?: number | string;
  badge?: number;
}

interface DemoTabsProps {
  tabs: readonly DemoTab[];
  active: number;
  className?: string;
}

/** The room panel's segmented Up next / Chat / People switch. */
export function DemoTabs({ tabs, active, className }: DemoTabsProps) {
  return (
    <div
      inert
      aria-hidden="true"
      className={classNames(
        'border-theme bg-theme flex min-w-0 items-center gap-1 rounded-xl border p-1',
        className,
      )}
    >
      {tabs.map((tab, index) => (
        <span
          key={tab.label}
          className={classNames(
            'flex min-h-8 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors duration-200',
            index === active
              ? 'bg-theme-elevated text-theme shadow-xs'
              : 'text-theme-muted',
          )}
        >
          <span className="truncate">{tab.label}</span>
          {tab.count !== undefined && (
            <span className="text-theme-subtle tabular-nums">{tab.count}</span>
          )}
          {tab.badge !== undefined && tab.badge > 0 && (
            <span className="bg-primary text-on-primary rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold tabular-nums">
              {tab.badge}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

interface DemoLabelProps {
  children: string;
  className?: string;
}

/** Small section label, in the sentence case the app uses. */
export function DemoLabel({ children, className }: DemoLabelProps) {
  return (
    <p
      className={classNames('text-theme-muted text-xs font-medium', className)}
    >
      {children}
    </p>
  );
}

interface DemoSwitchProps {
  checked: boolean;
}

/** The settings switch, drawn without an input. */
export function DemoSwitch({ checked }: DemoSwitchProps) {
  return (
    <span
      aria-hidden="true"
      className={classNames(
        'relative inline-flex h-5.5 w-9.5 shrink-0 items-center rounded-full border transition-colors duration-200',
        checked && 'border-primary bg-primary',
        !checked &&
          'border-black/10 bg-black/10 dark:border-white/10 dark:bg-white/15',
      )}
    >
      <span
        className={classNames(
          'size-4.5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out',
          checked ? 'translate-x-4.25' : 'translate-x-0.25',
        )}
      />
    </span>
  );
}
