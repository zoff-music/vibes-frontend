import type { RoomType } from '@vibes/models';
import { classNames } from '@vibes/shared';
import {
  CircleHalfIcon,
  CloseIcon,
  InfoIcon,
  PlayIcon,
  RemoteIcon,
  ResetIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
} from '@vibes/ui/web';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/compat';
import { useAppRootData } from '../../root/clientRootData';
import {
  readSettingsTab,
  SETTINGS_TAB_LABELS,
  type SettingsSearchItem,
  type SettingsTab,
  searchDesktopSettings,
} from '../../utils/desktopSettings';
import { AboutSettings } from './AboutSettings';
import {
  AppearanceSettings,
  GeneralSettings,
  PlaybackSettings,
  ShortcutsSettings,
  useDesktopDefaultsRestore,
} from './DesktopPreferences';
import {
  focusRing,
  sectionLabel,
  sidebarRow,
  sidebarRowSelected,
  toolButton,
  toolIdle,
} from './desktopStyles';
import { LibraryIcon } from './LibraryIcon';
import { RemoteSettings } from './RemoteSettings';
import { roomToneText } from './roomTone';

export { readSettingsTab, type SettingsTab };

export interface SettingsRoom {
  id: string;
  name: string;
  roomType: RoomType;
}

interface DesktopSettingsProps {
  tab: SettingsTab;
  /** The room you're in or listening to. Adds a Current Room section. */
  room: SettingsRoom | null;
  onSelect: (tab: SettingsTab) => void;
  /** Closes the modal and returns to the active room or library. */
  onClose: () => void;
  /** Web platform mode omits desktop-only Shortcuts/About tabs and sidebar toggles. */
  web?: boolean;
  /** The room section's content. */
  children?: ComponentChildren;
}

interface SettingsNavGroup {
  readonly heading: string;
  readonly tabs: readonly SettingsTab[];
}

function getNavGroups(
  hasRoom: boolean,
  web: boolean,
): readonly SettingsNavGroup[] {
  const groups: SettingsNavGroup[] = [
    {
      heading: 'Preferences',
      tabs: web
        ? ['general', 'appearance', 'playback']
        : ['general', 'appearance', 'playback', 'remote'],
    },
  ];
  if (hasRoom) {
    groups.push({
      heading: 'Current Room',
      tabs: ['room'],
    });
  }
  if (!web) {
    groups.push({
      heading: 'Reference',
      tabs: ['shortcuts', 'about'],
    });
  }
  return groups;
}

export function scrollAndPulseSettingTarget(targetId: string) {
  const target = document.getElementById(targetId);
  if (!target) return false;
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  target.scrollIntoView({
    behavior: reducedMotion ? 'auto' : 'smooth',
    block: target.hasAttribute('data-section') ? 'start' : 'center',
  });
  target.focus({ preventScroll: true });
  if (reducedMotion) return true;
  target.classList.remove('settings-search-target-pulse');
  void target.offsetWidth;
  target.classList.add('settings-search-target-pulse');
  const clear = () => target.classList.remove('settings-search-target-pulse');
  target.addEventListener('animationend', clear, { once: true });
  return true;
}

/**
 * T3 Code-inspired floating two-pane Settings modal for Zoff Desktop:
 * searchable left section sidebar, sticky breadcrumb header, grouped sections,
 * and smooth backdrop / Escape dismissal over the live workspace.
 */
export function DesktopSettings({
  tab,
  room,
  onSelect,
  onClose,
  web = false,
  children,
}: DesktopSettingsProps) {
  const fallbackTab: SettingsTab =
    web &&
    tab !== 'general' &&
    tab !== 'appearance' &&
    tab !== 'playback' &&
    tab !== 'room'
      ? 'general'
      : tab;
  const active: SettingsTab =
    fallbackTab === 'room' && !room ? 'general' : fallbackTab;
  const rootData = useAppRootData();
  const displayName = rootData?.sessionProfile?.name ?? null;
  const { hasChanges, restore } = useDesktopDefaultsRestore();

  const dialogRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const backdropPressRef = useRef(false);

  const [query, setQuery] = useState('');
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const [pendingTarget, setPendingTarget] = useState<{
    tab: SettingsTab;
    id: string;
  } | null>(null);
  const lastActiveTabRef = useRef(active);

  const rawResults = searchDesktopSettings(query, Boolean(room));
  const results = web
    ? rawResults.filter(
        (item) =>
          item.tab !== 'shortcuts' &&
          item.tab !== 'about' &&
          item.tab !== 'remote' &&
          item.id !== 'setting-sidebar' &&
          item.id !== 'setting-inspector',
      )
    : rawResults;
  const isSearching = query.trim().length > 0;
  const hasResults = results.length > 0;
  const clampedResultIndex = Math.min(
    activeResultIndex,
    Math.max(results.length - 1, 0),
  );
  const navGroups = getNavGroups(Boolean(room), web);
  const flatWebTabs = navGroups.flatMap((group) => group.tabs);
  const showRestoreInHeader =
    active === 'general' || active === 'appearance' || active === 'playback';

  // Focus the dialog surface on mount without painting a stray control ring.
  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, []);

  // Scroll the right pane to top when switching sections (unless jumping to a search hit).
  useEffect(() => {
    if (lastActiveTabRef.current === active) return;
    lastActiveTabRef.current = active;
    if (pendingTarget?.tab === active) return;
    contentScrollRef.current?.scrollTo({ top: 0 });
  }, [active, pendingTarget]);

  // After switching sections from search, scroll and highlight the target row.
  useEffect(() => {
    if (!pendingTarget || pendingTarget.tab !== active) return;
    const frame = window.requestAnimationFrame(() => {
      if (scrollAndPulseSettingTarget(pendingTarget.id)) {
        setPendingTarget(null);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active, pendingTarget]);

  const dismiss = () => {
    const focused = document.activeElement;
    if (
      focused instanceof HTMLElement &&
      dialogRef.current?.contains(focused)
    ) {
      focused.blur();
    }
    onClose();
  };

  // Global keyboard shortcuts while the modal is open: Esc, Cmd+F, and "/".
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;

      const isFind =
        event.key.toLowerCase() === 'f' &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey;
      const isSlash =
        event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey;

      if (isFind || isSlash) {
        const target = event.target;
        const inField =
          target instanceof HTMLElement &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable);
        if (isSlash && inField) return;
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (event.key === 'Escape') {
        if (event.repeat) return;
        if (query.trim().length > 0) {
          event.preventDefault();
          setQuery('');
          setActiveResultIndex(0);
          return;
        }
        event.preventDefault();
        const focused = document.activeElement;
        if (
          focused instanceof HTMLElement &&
          dialogRef.current?.contains(focused)
        ) {
          focused.blur();
        }
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, query]);

  const selectSearchResult = (item: SettingsSearchItem) => {
    setQuery('');
    setActiveResultIndex(0);
    if (item.tab === active) {
      scrollAndPulseSettingTarget(item.id);
      return;
    }
    setPendingTarget({ tab: item.tab, id: item.id });
    onSelect(item.tab);
  };

  const handleSearchKeyDown = (event: KeyboardEvent) => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && query.length > 0) {
      event.preventDefault();
      event.stopPropagation();
      setQuery('');
      setActiveResultIndex(0);
      return;
    }
    if (!hasResults) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveResultIndex((clampedResultIndex + 1) % results.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveResultIndex(
        (clampedResultIndex - 1 + results.length) % results.length,
      );
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = results[clampedResultIndex];
      if (chosen) selectSearchResult(chosen);
    }
  };

  const currentSectionTitle =
    active === 'room' && room ? room.name : SETTINGS_TAB_LABELS[active];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pt-12 sm:p-6 sm:pt-12 lg:p-10">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close Settings"
        className="fixed inset-0 cursor-default bg-black/50 backdrop-blur-xs"
        onPointerDown={() => {
          backdropPressRef.current = true;
        }}
        onClick={() => {
          if (backdropPressRef.current) dismiss();
          backdropPressRef.current = false;
        }}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        tabIndex={-1}
        onPointerUp={() => {
          backdropPressRef.current = false;
        }}
        className={classNames(
          'desktop-settings-modal border-theme bg-theme text-theme relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border shadow-2xl outline-none sm:flex-row',
          web ? 'h-[min(82dvh,44rem)] w-full max-w-4xl' : 'size-full',
        )}
      >
        {web && (
          <nav
            aria-label="Settings sections"
            className="border-theme bg-theme-surface flex shrink-0 items-center gap-1 overflow-x-auto border-b px-3 py-2 sm:hidden"
          >
            {flatWebTabs.map((sectionTab) => {
              const isActive = active === sectionTab;
              const label =
                sectionTab === 'room' && room
                  ? room.name
                  : SETTINGS_TAB_LABELS[sectionTab];
              return (
                <button
                  key={sectionTab}
                  type="button"
                  {...(isActive && { 'aria-current': 'page' })}
                  onClick={() => onSelect(sectionTab)}
                  className={classNames(
                    'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors',
                    focusRing,
                    isActive
                      ? 'bg-theme-elevated text-theme shadow-xs'
                      : 'text-theme-muted hover:text-theme',
                  )}
                >
                  <SettingsSectionIcon tab={sectionTab} room={room} />
                  <span className="max-w-32 truncate">{label}</span>
                </button>
              );
            })}
          </nav>
        )}

        <nav
          aria-label="Settings sections"
          className={classNames(
            'border-theme bg-theme-surface w-56 shrink-0 flex-col border-r sm:w-60',
            web ? 'hidden sm:flex' : 'flex',
          )}
        >
          <div className="shrink-0 p-3 pb-2">
            <div className="border-theme bg-theme/70 focus-within:border-secondary focus-within:ring-secondary/25 focus-within:bg-theme hover:bg-theme-hover flex h-8 items-center gap-2 rounded-lg border px-2.5 transition-colors focus-within:ring-2">
              <SearchIcon className="text-theme-subtle size-3.5 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                placeholder="Search"
                aria-label="Search settings"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={isSearching && hasResults}
                {...(isSearching &&
                  hasResults && {
                    'aria-controls': 'settings-search-results',
                    'aria-activedescendant': `settings-search-result-${results[clampedResultIndex]?.id ?? ''}`,
                  })}
                onInput={(event) => {
                  setQuery(event.currentTarget.value);
                  setActiveResultIndex(0);
                }}
                onKeyDown={handleSearchKeyDown}
                className="text-theme placeholder:text-theme-subtle text-ui min-w-0 flex-1 bg-transparent outline-none"
              />
              {isSearching && (
                <button
                  type="button"
                  aria-label="Clear settings search"
                  onClick={() => {
                    setQuery('');
                    setActiveResultIndex(0);
                    searchInputRef.current?.focus();
                  }}
                  className={classNames(
                    'text-theme-subtle hover:text-theme inline-flex size-4 shrink-0 items-center justify-center rounded',
                    focusRing,
                  )}
                >
                  <CloseIcon className="size-3" />
                </button>
              )}
              {!isSearching && (
                <kbd className="border-theme bg-theme-elevated text-theme-subtle text-2xs shrink-0 rounded border px-1.5 py-0.5 font-mono">
                  /
                </kbd>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-1.5">
            {isSearching && !hasResults && (
              <p
                role="status"
                className="text-theme-muted px-2 py-8 text-center text-xs"
              >
                No settings found
              </p>
            )}

            {isSearching && hasResults && (
              <div
                id="settings-search-results"
                role="listbox"
                aria-label="Settings search results"
                className="flex flex-col gap-0.5"
              >
                {results.map((item, index) => {
                  const selected = index === clampedResultIndex;
                  const sectionTitle =
                    item.tab === 'room' && room
                      ? room.name
                      : SETTINGS_TAB_LABELS[item.tab];
                  return (
                    <button
                      key={item.id}
                      id={`settings-search-result-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      tabIndex={-1}
                      onMouseMove={() => setActiveResultIndex(index)}
                      onClick={() => selectSearchResult(item)}
                      className={classNames(
                        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
                        focusRing,
                        selected && sidebarRowSelected,
                        !selected && 'hover:bg-theme-hover',
                      )}
                    >
                      <SettingsSectionIcon tab={item.tab} room={room} />
                      <span className="min-w-0 flex-1">
                        <span className="text-theme text-ui block truncate font-medium">
                          {item.title}
                        </span>
                        <span className="text-theme-subtle text-2xs block truncate">
                          {sectionTitle}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {!isSearching && (
              <div className="flex flex-col gap-4 pb-2">
                {navGroups.map((group) => (
                  <div key={group.heading} className="flex flex-col gap-0.5">
                    <h3 className={sectionLabel}>{group.heading}</h3>
                    {group.tabs.map((sectionTab) => {
                      const isActive = active === sectionTab;
                      const label =
                        sectionTab === 'room' && room
                          ? room.name
                          : SETTINGS_TAB_LABELS[sectionTab];
                      return (
                        <button
                          key={sectionTab}
                          type="button"
                          {...(isActive && { 'aria-current': 'page' })}
                          onClick={() => onSelect(sectionTab)}
                          className={classNames(
                            sidebarRow,
                            isActive && sidebarRowSelected,
                            !isActive && 'text-theme-muted hover:text-theme',
                          )}
                        >
                          <SettingsSectionIcon tab={sectionTab} room={room} />
                          <span className="truncate">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-theme shrink-0 border-t p-2.5">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                if (active === 'general') {
                  scrollAndPulseSettingTarget('setting-display-name');
                  return;
                }
                setPendingTarget({
                  tab: 'general',
                  id: 'setting-display-name',
                });
                onSelect('general');
              }}
              className={classNames(
                'hover:bg-theme-hover flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors',
                focusRing,
              )}
            >
              <span
                aria-hidden="true"
                className="bg-primary/18 text-primary-dark dark:text-primary-light inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold uppercase"
              >
                {(displayName?.trim().charAt(0) || 'Z').toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-theme text-ui block truncate font-medium">
                  {displayName?.trim() || 'Zoff Listener'}
                </span>
                <span className="text-theme-subtle text-caption block truncate">
                  Local session
                </span>
              </span>
            </button>
          </div>
        </nav>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="border-theme flex h-12 shrink-0 items-center gap-3 border-b pr-2.5 pl-5">
            <nav aria-label="Settings breadcrumb" className="min-w-0">
              <ol className="m-0 flex min-w-0 list-none items-center gap-2 p-0 text-sm">
                <li className="text-theme-muted shrink-0 font-medium">
                  Settings
                </li>
                <li aria-hidden="true" className="text-theme-subtle shrink-0">
                  /
                </li>
                <li
                  aria-current="page"
                  className="text-theme flex min-w-0 items-center gap-1.5 font-medium"
                >
                  {active === 'room' && room && (
                    <LibraryIcon
                      name={room.roomType === 'WATCH' ? 'watch' : 'music'}
                      className={classNames(
                        'size-3.5 shrink-0',
                        roomToneText(room.roomType),
                      )}
                    />
                  )}
                  <span className="truncate">{currentSectionTitle}</span>
                </li>
              </ol>
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              {showRestoreInHeader && (
                <button
                  type="button"
                  disabled={!hasChanges}
                  onClick={restore}
                  className={classNames(
                    'text-theme-muted hover:bg-theme-hover hover:text-theme inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-40',
                    focusRing,
                  )}
                >
                  <ResetIcon className="size-3.5" />
                  <span>Restore defaults</span>
                </button>
              )}
              <button
                type="button"
                onClick={dismiss}
                aria-label="Close Settings"
                title="Close (Esc)"
                className={classNames(toolButton, toolIdle)}
              >
                <CloseIcon className="size-4" />
              </button>
            </div>
          </header>

          <div
            ref={contentScrollRef}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-12"
          >
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-7">
              {active === 'general' && <GeneralSettings web={web} />}
              {active === 'appearance' && <AppearanceSettings web={web} />}
              {active === 'playback' && <PlaybackSettings />}
              {!web && active === 'remote' && <RemoteSettings />}
              {active === 'room' && children}
              {!web && active === 'shortcuts' && <ShortcutsSettings />}
              {!web && active === 'about' && <AboutSettings />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface SettingsSectionIconProps {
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
