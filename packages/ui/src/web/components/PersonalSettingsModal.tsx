import { displayNameMaxLength } from '@vibes/models/limits';
import { classNames } from '@vibes/shared';
import type { ThemeId } from '@vibes/shared/themeStore';
import { type FormEventHandler, type ReactNode, useRef } from 'preact/compat';
import { CircleHalfIcon, CloseIcon, MoonIcon, SunIcon } from '../icons';
import { Button } from './Button';
import { Modal } from './Modal';
import { SegmentedToggle } from './SegmentedToggle';

interface PersonalSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  name: string;
  onNameChange: (name: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isLoading: boolean;
  isSaving: boolean;
  error?: string;
  chatEnabled: boolean;
  onChatChange: (enabled: boolean) => void;
  autoRejoin?: boolean;
  onAutoRejoinChange?: (enabled: boolean) => void;
  persistentPlayer?: boolean;
  onPersistentPlayerChange?: (enabled: boolean) => void;
  themeId: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  matchCoverColor?: boolean;
  onMatchCoverColorChange?: (enabled: boolean) => void;
}

export function PersonalSettingsModal({
  isOpen,
  onClose,
  name,
  onNameChange,
  onSubmit,
  isLoading,
  isSaving,
  error,
  chatEnabled,
  onChatChange,
  autoRejoin = false,
  onAutoRejoinChange,
  persistentPlayer = false,
  onPersistentPlayerChange,
  themeId,
  onThemeChange,
  matchCoverColor = false,
  onMatchCoverColorChange,
}: PersonalSettingsModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <Modal
      ariaLabelledBy="personal-settings-title"
      initialFocusRef={inputRef}
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2
          id="personal-settings-title"
          className="text-theme font-sans text-base font-semibold tracking-normal normal-case"
        >
          Settings
        </h2>
        <Button
          aria-label="Close personal settings"
          onClick={onClose}
          size="icon"
          variant="ghost"
        >
          <CloseIcon className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-5">
        <section aria-labelledby="profile-display-name-title">
          <form className="space-y-3" onSubmit={onSubmit}>
            <label
              className="text-theme-muted block text-xs font-semibold tracking-wider uppercase"
              htmlFor="profile-name"
              id="profile-display-name-title"
            >
              Display name
            </label>
            <div className="flex items-center gap-2">
              <input
                className="border-theme bg-theme-surface text-theme placeholder:text-theme-subtle focus:border-secondary focus:ring-secondary/25 h-10 min-w-0 flex-1 rounded-xl border px-3.5 text-sm focus:ring-2 focus:outline-hidden"
                disabled={isLoading || isSaving}
                id="profile-name"
                maxLength={displayNameMaxLength}
                name="name"
                onChange={(event) => onNameChange(event.currentTarget.value)}
                placeholder={
                  isLoading ? 'Loading your profile…' : 'Display name'
                }
                ref={inputRef}
                required
                value={name}
              />
              <Button
                className="h-10 shrink-0 px-4"
                disabled={isLoading || isSaving || !name.trim()}
                type="submit"
                variant="primary"
              >
                {isSaving ? 'Saving…' : 'Save'}
              </Button>
            </div>
            {error && (
              <p aria-live="polite" className="text-error text-xs" role="alert">
                {error}
              </p>
            )}
          </form>
        </section>

        <div className="border-theme divide-theme bg-theme-surface divide-y rounded-2xl border px-4 [&>*]:py-3.5">
          <SegmentedToggle
            label="Show chat"
            description="Enable room chat in the sidebar"
            variant="plain-full"
            checked={chatEnabled}
            onChange={onChatChange}
          />

          {onAutoRejoinChange && (
            <SegmentedToggle
              label="Auto-rejoin on return"
              description="Reopen your last room when returning"
              variant="plain-full"
              checked={autoRejoin}
              onChange={onAutoRejoinChange}
            />
          )}

          {onPersistentPlayerChange && (
            <SegmentedToggle
              label="Persistent player"
              description="Keep playback running while browsing"
              variant="plain-full"
              checked={persistentPlayer}
              onChange={onPersistentPlayerChange}
            />
          )}
        </div>

        <section
          aria-labelledby="profile-appearance-title"
          className="border-theme border-t pt-5"
        >
          <h3
            className="text-theme-muted font-sans text-xs font-semibold tracking-wider uppercase"
            id="profile-appearance-title"
          >
            Appearance
          </h3>
          <div
            className="border-theme bg-theme-surface mt-3 grid grid-cols-3 gap-1 rounded-xl border p-1"
            role="radiogroup"
          >
            <ThemeButton
              active={themeId === 'auto'}
              defaultTheme
              icon={<CircleHalfIcon className="block h-4 w-4" />}
              label="Auto"
              onSelect={() => onThemeChange('auto')}
              value="auto"
            />
            <ThemeButton
              active={themeId === 'light'}
              icon={<SunIcon className="block h-4 w-4" />}
              label="Light"
              onSelect={() => onThemeChange('light')}
              value="light"
            />
            <ThemeButton
              active={themeId === 'dark'}
              icon={<MoonIcon className="block h-4 w-4" />}
              label="Dark"
              onSelect={() => onThemeChange('dark')}
              value="dark"
            />
          </div>
          {onMatchCoverColorChange && (
            <div className="mt-4">
              <SegmentedToggle
                label="Match cover art"
                description="Tint rooms with the active track artwork"
                variant="plain-full"
                checked={matchCoverColor}
                onChange={onMatchCoverColorChange}
              />
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}

interface ThemeButtonProps {
  active: boolean;
  defaultTheme?: boolean;
  icon: ReactNode;
  label: string;
  onSelect: () => void;
  value: string;
}

function ThemeButton({
  active,
  icon,
  label,
  onSelect,
  value,
}: ThemeButtonProps) {
  return (
    <label className="min-w-0 cursor-pointer">
      <input
        checked={active}
        className="peer sr-only"
        name="profile-theme"
        onChange={onSelect}
        type="radio"
        value={value}
      />
      <span
        className={classNames(
          'flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition-all duration-150 peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-secondary',
          active
            ? 'border-theme-strong bg-theme-elevated text-theme shadow-xs'
            : 'border-transparent text-theme-muted hover:text-theme',
        )}
      >
        <span className="flex h-4 items-center justify-center">{icon}</span>
        <span className="leading-none">{label}</span>
      </span>
    </label>
  );
}
