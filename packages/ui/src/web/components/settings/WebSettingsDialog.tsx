import type { SessionProfile } from '@vibes/models';
import { classNames } from '@vibes/shared';
import type { ComponentChildren, RefObject } from 'preact';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/compat';
import {
  deviceSettingsSearchItems,
  SETTINGS_TAB_LABELS,
  type SettingsSearchItem,
  type SettingsTab,
  searchSettings,
} from '../../../shared/settings';
import { CloseIcon, ResetIcon, SearchIcon } from '../../icons';
import { roomTone } from '../../roomTone';
import { AccountSettings } from './AccountSettings';
import { DeviceAppearance } from './DeviceAppearance';
import { type SettingsRoom, SettingsSectionIcon } from './SettingsSectionIcon';
import { scrollAndPulseSettingTarget } from './scrollAndPulseSettingTarget';
import {
  focusRing,
  sectionLabel,
  sidebarRow,
  sidebarRowSelected,
  toolButton,
  toolIdle,
} from './styles';

interface WebSettingsDialogProps {
  profilePath: string;
  initialProfile?: SessionProfile | null;
  onClose: () => void;
  defaults: { hasChanges: boolean; restore: () => void };
  tab?: SettingsTab;
  room?: SettingsRoom | null;
  /** Room controls are supplied by the app that owns the room actions. */
  children?: ComponentChildren;
  general?: ComponentChildren;
  appearance?: ComponentChildren;
  playback?: ComponentChildren;
  agents?: (active: boolean) => ComponentChildren;
  searchItems?: readonly SettingsSearchItem[];
}

const sectionId = (section: SettingsTab) => `settings-section-${section}`;

function sectionLabelFor(section: SettingsTab, room: SettingsRoom | null) {
  if (section === 'room' && room) return room.name;
  return SETTINGS_TAB_LABELS[section];
}

function isVisible(element: HTMLElement | null) {
  return Boolean(element && element.offsetParent !== null);
}

/**
 * Web settings: one scrolling list, like the phone app. The room you're in
 * comes first, and the sidebar jumps between sections instead of hiding them.
 */
export function WebSettingsDialog({
  profilePath,
  initialProfile = null,
  tab = 'general',
  room = null,
  defaults: { hasChanges, restore },
  onClose,
  children,
  general,
  appearance,
  playback,
  agents,
  searchItems = deviceSettingsSearchItems,
}: WebSettingsDialogProps) {
  const hasRoom = Boolean(room);
  const hasPlayback = Boolean(playback);
  const hasAgents = Boolean(agents);
  const sections = useMemo(() => {
    const tabs: SettingsTab[] = ['general', 'appearance'];
    if (hasRoom) tabs.unshift('room');
    if (hasPlayback) tabs.push('playback');
    if (hasAgents) tabs.push('agents');
    return tabs;
  }, [hasRoom, hasPlayback, hasAgents]);
  const initialSection = sections.includes(tab) ? tab : sections[0];
  const [displayName, setDisplayName] = useState(
    initialProfile?.name.trim() ?? '',
  );
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sidebarSearchRef = useRef<HTMLInputElement>(null);
  const inlineSearchRef = useRef<HTMLInputElement>(null);
  const backdropPressRef = useRef(false);
  const jumpingRef = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState<SettingsTab>(initialSection);
  const [query, setQuery] = useState('');
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);

  const results = searchSettings(query, searchItems).filter((item) =>
    sections.includes(item.tab),
  );
  const isSearching = query.trim().length > 0;
  const clampedResultIndex = Math.min(
    activeResultIndex,
    Math.max(results.length - 1, 0),
  );

  // Open on the requested section without animating past the ones above it.
  const openingSectionRef = useRef(
    initialSection === sections[0] ? null : initialSection,
  );
  useLayoutEffect(() => {
    setMounted(true);
    const previousFocus = document.activeElement;
    const opening = openingSectionRef.current;
    const target = opening && document.getElementById(sectionId(opening));
    (target ?? dialogRef.current)?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'start' });
    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  // Switching between sidebar and phone layouts reflows every section above
  // the agent controls. Keep their heading aligned with the top of the pane.
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || active !== 'agents' || isSearching) return;
    let width = root.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (root.offsetWidth === width) return;
      width = root.offsetWidth;
      document
        .getElementById(sectionId(active))
        ?.scrollIntoView({ block: 'start' });
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [active, isSearching]);

  // Highlight the section that owns the top of the list.
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || isSearching) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (jumpingRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const first = visible[0]?.target.getAttribute('data-section');
        const section = sections.find((tab) => tab === first);
        if (section) setActive(section);
      },
      { root, rootMargin: '0px 0px -65% 0px', threshold: 0 },
    );
    for (const section of sections) {
      const element = document.getElementById(sectionId(section));
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [isSearching, sections]);

  // Search hits live in the list; wait for it to render before jumping.
  useEffect(() => {
    if (!pendingTarget || isSearching) return;
    const frame = window.requestAnimationFrame(() => {
      if (scrollAndPulseSettingTarget(pendingTarget)) setPendingTarget(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pendingTarget, isSearching]);

  const clearSearch = () => {
    setQuery('');
    setActiveResultIndex(0);
  };

  const focusSearch = () => {
    const input = isVisible(sidebarSearchRef.current)
      ? sidebarSearchRef.current
      : inlineSearchRef.current;
    input?.focus();
    input?.select();
  };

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

  const handleWindowKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === 'Tab' && dialogRef.current) {
      const controls = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]',
        ),
      ).filter(
        (control) =>
          control.tabIndex >= 0 &&
          !control.matches(':disabled') &&
          isVisible(control),
      );
      const first = controls[0];
      const last = controls.at(-1);
      const focused = document.activeElement;
      if (
        event.shiftKey &&
        (focused === first || focused === dialogRef.current)
      ) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && focused === last) {
        event.preventDefault();
        first?.focus();
      }
      return;
    }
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
      focusSearch();
      return;
    }
    if (event.key !== 'Escape' || event.repeat) return;
    event.preventDefault();
    if (query.trim().length > 0) {
      clearSearch();
      return;
    }
    dismiss();
  };
  const windowKeyDownRef = useRef(handleWindowKeyDown);
  windowKeyDownRef.current = handleWindowKeyDown;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) =>
      windowKeyDownRef.current(event);
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const jumpTo = (section: SettingsTab) => {
    clearSearch();
    setActive(section);
    const element = document.getElementById(sectionId(section));
    if (!element) return;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    jumpingRef.current = true;
    element.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    window.setTimeout(() => {
      jumpingRef.current = false;
    }, 600);
  };

  const selectResult = (item: SettingsSearchItem) => {
    clearSearch();
    setActive(item.tab);
    setPendingTarget(item.id);
  };

  const handleSearchKeyDown = (event: KeyboardEvent) => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && query.length > 0) {
      event.preventDefault();
      event.stopPropagation();
      clearSearch();
      return;
    }
    if (results.length === 0) return;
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
      if (chosen) selectResult(chosen);
    }
  };

  const searchProps = {
    query,
    resultsVisible: isSearching && results.length > 0,
    activeId: results[clampedResultIndex]?.id ?? '',
    onInput: (value: string) => {
      setQuery(value);
      setActiveResultIndex(0);
    },
    onKeyDown: handleSearchKeyDown,
    onClear: () => {
      clearSearch();
      focusSearch();
    },
  };

  const resultList = (listId: string) => (
    <SearchResults
      listId={listId}
      results={results}
      room={room}
      selectedIndex={clampedResultIndex}
      onHover={setActiveResultIndex}
      onSelect={selectResult}
    />
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6 lg:p-10">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close Settings"
        className="web-settings-backdrop fixed inset-0 cursor-default bg-black/45 backdrop-blur-[2px]"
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
        aria-labelledby="web-settings-title"
        tabIndex={-1}
        onPointerUp={() => {
          backdropPressRef.current = false;
        }}
        className="web-settings modal-surface border-theme bg-theme text-theme relative flex h-[calc(100dvh-0.75rem)] w-full min-w-0 flex-col overflow-hidden rounded-t-2xl border shadow-2xl outline-none sm:h-[min(84dvh,46rem)] sm:max-w-4xl sm:flex-row sm:rounded-2xl"
      >
        <nav
          aria-label="Settings sections"
          className="border-theme bg-theme-surface hidden w-60 shrink-0 flex-col border-r sm:flex"
        >
          <div className="shrink-0 p-3 pb-2">
            <SearchField
              listId="settings-sidebar-results"
              inputRef={sidebarSearchRef}
              {...searchProps}
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-1.5">
            {isSearching && resultList('settings-sidebar-results')}
            {!isSearching && (
              <div className="flex flex-col gap-0.5">
                <h3 className={sectionLabel}>Settings</h3>
                {sections.map((section) => {
                  const selected = active === section;
                  return (
                    <button
                      key={section}
                      type="button"
                      {...(selected && { 'aria-current': 'location' })}
                      onClick={() => jumpTo(section)}
                      className={classNames(
                        sidebarRow,
                        selected && sidebarRowSelected,
                        !selected && 'text-theme-muted hover:text-theme',
                      )}
                    >
                      <SettingsSectionIcon tab={section} room={room} />
                      <span className="truncate">
                        {sectionLabelFor(section, room)}
                      </span>
                      {section === 'room' && room && (
                        <span className="text-theme-subtle text-2xs ml-auto shrink-0">
                          This room
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="border-theme shrink-0 border-t p-2.5">
            <button
              type="button"
              onClick={() => {
                clearSearch();
                setActive('general');
                setPendingTarget('setting-display-name');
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
                {(displayName?.charAt(0) || 'Z').toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-theme text-ui block truncate font-medium">
                  {displayName || 'Zoff Listener'}
                </span>
                <span className="text-theme-subtle text-caption block truncate">
                  Local session
                </span>
              </span>
            </button>
          </div>
        </nav>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="border-theme flex h-13 shrink-0 items-center gap-3 border-b pr-2.5 pl-5">
            <span
              aria-hidden="true"
              className="bg-theme-elevated absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full sm:hidden"
            />
            <h2
              id="web-settings-title"
              className="text-theme flex min-w-0 items-center gap-2 text-sm font-semibold"
            >
              <span>Settings</span>
              <span
                aria-hidden="true"
                className="text-theme-subtle hidden font-normal sm:inline"
              >
                /
              </span>
              <span
                key={active}
                className="web-settings-crumb text-theme-muted hidden min-w-0 truncate font-medium sm:inline"
              >
                {sectionLabelFor(active, room)}
              </span>
            </h2>
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              {active !== 'agents' && active !== 'room' && (
                <button
                  type="button"
                  disabled={!mounted || !hasChanges}
                  onClick={restore}
                  className={classNames(
                    'text-theme-muted hover:bg-theme-hover hover:text-theme inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-40',
                    focusRing,
                  )}
                >
                  <ResetIcon className="size-3.5" />
                  <span className="hidden sm:inline">Restore defaults</span>
                  <span className="sm:hidden">Reset</span>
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

          <div className="border-theme shrink-0 border-b px-4 py-2.5 sm:hidden">
            <SearchField
              listId="settings-inline-results"
              inputRef={inlineSearchRef}
              {...searchProps}
            />
          </div>

          <div
            ref={scrollRef}
            className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
          >
            {isSearching && (
              <div className="p-3 sm:hidden">
                {resultList('settings-inline-results')}
              </div>
            )}
            <div
              className={classNames(
                'mx-auto flex h-full w-full max-w-2xl flex-col gap-12 px-4 pt-5 sm:px-8 sm:pt-7',
                isSearching && 'max-sm:hidden',
              )}
            >
              {sections.map((section) => (
                <section
                  key={section}
                  id={sectionId(section)}
                  data-section={section}
                  tabIndex={-1}
                  aria-labelledby={`${sectionId(section)}-title`}
                  className="flex shrink-0 scroll-mt-5 flex-col gap-6 outline-none last:min-h-full last:pb-16 sm:scroll-mt-7"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="border-theme bg-theme-surface text-theme-muted inline-flex size-8 shrink-0 items-center justify-center rounded-lg border"
                    >
                      <SettingsSectionIcon tab={section} room={room} />
                    </span>
                    <h3
                      id={`${sectionId(section)}-title`}
                      className="text-theme min-w-0 truncate text-base font-semibold"
                    >
                      {sectionLabelFor(section, room)}
                    </h3>
                    {section === 'room' && room && (
                      <span
                        className={classNames(
                          'inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
                          roomTone(room.roomType),
                        )}
                      >
                        {room.roomType === 'WATCH' ? 'Watch' : 'Music'}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-7">
                    {section === 'room' && children}
                    {section === 'general' && (
                      <>
                        <AccountSettings
                          profilePath={profilePath}
                          initialProfile={initialProfile}
                          onSavedName={setDisplayName}
                        />
                        {general}
                      </>
                    )}
                    {section === 'appearance' &&
                      (appearance ?? <DeviceAppearance />)}
                    {section === 'playback' && playback}
                    {section === 'agents' && agents?.(active === 'agents')}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SearchFieldProps {
  listId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  resultsVisible: boolean;
  activeId: string;
  onInput: (value: string) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onClear: () => void;
}

function SearchField({
  listId,
  inputRef,
  query,
  resultsVisible,
  activeId,
  onInput,
  onKeyDown,
  onClear,
}: SearchFieldProps) {
  return (
    <div className="border-theme bg-theme/70 focus-within:border-secondary focus-within:ring-secondary/25 focus-within:bg-theme hover:bg-theme-hover flex h-9 items-center gap-2 rounded-lg border px-2.5 transition-colors focus-within:ring-2 sm:h-8">
      <SearchIcon className="text-theme-subtle size-3.5 shrink-0" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        placeholder="Search settings"
        aria-label="Search settings"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={resultsVisible}
        {...(resultsVisible && {
          'aria-controls': listId,
          'aria-activedescendant': `${listId}-${activeId}`,
        })}
        onInput={(event) => onInput(event.currentTarget.value)}
        onKeyDown={onKeyDown}
        className="text-theme placeholder:text-theme-subtle text-ui min-w-0 flex-1 bg-transparent outline-none"
      />
      {query.length > 0 && (
        <button
          type="button"
          aria-label="Clear settings search"
          onClick={onClear}
          className={classNames(
            'text-theme-subtle hover:text-theme inline-flex size-5 shrink-0 items-center justify-center rounded',
            focusRing,
          )}
        >
          <CloseIcon className="size-3" />
        </button>
      )}
      {query.length === 0 && (
        <kbd className="border-theme bg-theme-elevated text-theme-subtle text-2xs hidden shrink-0 rounded border px-1.5 py-0.5 font-mono sm:inline">
          /
        </kbd>
      )}
    </div>
  );
}

interface SearchResultsProps {
  listId: string;
  results: readonly SettingsSearchItem[];
  room: SettingsRoom | null;
  selectedIndex: number;
  onHover: (index: number) => void;
  onSelect: (item: SettingsSearchItem) => void;
}

function SearchResults({
  listId,
  results,
  room,
  selectedIndex,
  onHover,
  onSelect,
}: SearchResultsProps) {
  if (results.length === 0) {
    return (
      <p
        role="status"
        className="text-theme-muted px-2 py-8 text-center text-xs"
      >
        No settings found
      </p>
    );
  }
  return (
    <div
      id={listId}
      role="listbox"
      aria-label="Settings search results"
      className="flex flex-col gap-0.5"
    >
      {results.map((item, index) => {
        const selected = index === selectedIndex;
        const section = item.tab;
        return (
          <button
            key={item.id}
            id={`${listId}-${item.id}`}
            type="button"
            role="option"
            aria-selected={selected}
            tabIndex={-1}
            onMouseMove={() => onHover(index)}
            onClick={() => onSelect(item)}
            className={classNames(
              'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
              focusRing,
              selected && sidebarRowSelected,
              !selected && 'hover:bg-theme-hover',
            )}
          >
            <SettingsSectionIcon tab={section} room={room} />
            <span className="min-w-0 flex-1">
              <span className="text-theme text-ui block truncate font-medium">
                {item.title}
              </span>
              <span className="text-theme-subtle text-2xs block truncate">
                {sectionLabelFor(section, room)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
