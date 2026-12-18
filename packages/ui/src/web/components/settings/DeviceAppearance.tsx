import { classNames, showToast } from '@vibes/shared';
import { useChatPreferenceStore } from '@vibes/shared/chatPreferenceStore';
import { type ThemeId, useThemeStore } from '@vibes/shared/themeStore';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/compat';
import { CheckIcon, CircleHalfIcon, MoonIcon, SunIcon } from '../../icons';
import { FormRow, FormSection, Switch } from './controls';
import { focusRing } from './styles';

interface ThemeCardOption {
  readonly id: ThemeId;
  readonly label: string;
  readonly caption: string;
}

const themeCards: readonly ThemeCardOption[] = [
  {
    id: 'auto',
    label: 'Auto',
    caption: 'Match system',
  },
  {
    id: 'light',
    label: 'Light',
    caption: 'Lavender light',
  },
  {
    id: 'dark',
    label: 'Dark',
    caption: 'Plum night',
  },
];

export function useDeviceDefaultsRestore() {
  const themeId = useThemeStore((state) => state.themeId);
  const chatEnabled = useChatPreferenceStore((state) => state.enabled);
  const restore = () => {
    useThemeStore.getState().setTheme('auto');
    useChatPreferenceStore.getState().setEnabled(true);
    showToast('Restored default preferences', 'success');
  };
  return { hasChanges: themeId !== 'auto' || !chatEnabled, restore };
}

interface DeviceAppearanceProps {
  themeOptions?: ComponentChildren;
  workspaceOptions?: ComponentChildren;
}

export function DeviceAppearance({
  themeOptions,
  workspaceOptions,
}: DeviceAppearanceProps) {
  const themeId = useThemeStore((state) => state.themeId);
  const setTheme = useThemeStore((state) => state.setTheme);
  const chatEnabled = useChatPreferenceStore((state) => state.enabled);
  const setChatEnabled = useChatPreferenceStore((state) => state.setEnabled);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTheme = mounted ? themeId : null;
  return (
    <>
      <FormSection
        id="setting-theme"
        className="@container"
        title="Theme"
        description="Choose how Zoff looks on this device."
      >
        <fieldset
          aria-label="Theme"
          className="m-0 grid min-w-0 grid-cols-3 gap-2 border-0 p-2 @md:gap-3 @md:p-4"
        >
          {themeCards.map((card) => {
            const active = activeTheme === card.id;
            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(card.id)}
                className={classNames(
                  'group relative flex min-w-0 flex-col gap-2 rounded-xl border p-1.5 text-left transition-colors @md:p-2.5',
                  focusRing,
                  active &&
                    'border-primary bg-primary/8 dark:bg-primary/14 shadow-xs',
                  !active && 'border-theme bg-theme hover:bg-theme-hover',
                )}
              >
                <ThemePreviewSwatch mode={card.id} />
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <div className="min-w-0">
                    <span className="text-theme text-ui flex items-center gap-1.5 font-medium">
                      {card.id === 'auto' && (
                        <CircleHalfIcon className="text-theme-muted size-3.5 shrink-0" />
                      )}
                      {card.id === 'light' && (
                        <SunIcon className="text-theme-muted size-3.5 shrink-0" />
                      )}
                      {card.id === 'dark' && (
                        <MoonIcon className="text-theme-muted size-3.5 shrink-0" />
                      )}
                      <span className="truncate">{card.label}</span>
                    </span>
                    <span className="text-theme-subtle text-caption hidden truncate @md:block">
                      {card.caption}
                    </span>
                  </div>
                  {active && (
                    <span className="bg-primary text-on-primary absolute top-2.5 right-2.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full @md:static">
                      <CheckIcon className="size-2.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </fieldset>
        {themeOptions}
      </FormSection>
      <FormSection
        title="Workspace"
        description={
          workspaceOptions
            ? 'Control which panels stay visible around the stage.'
            : 'Control room interface preferences.'
        }
      >
        {workspaceOptions}
        <FormRow
          id="setting-show-chat"
          label="Show chat"
          description="Enable the Chat tab inside the room inspector."
        >
          <Switch
            label="Show chat"
            checked={!mounted || chatEnabled}
            onChange={setChatEnabled}
          />
        </FormRow>
      </FormSection>
    </>
  );
}

interface ThemePreviewSwatchProps {
  mode: ThemeId;
}

function ThemePreviewSwatch({ mode }: ThemePreviewSwatchProps) {
  return (
    <div
      aria-hidden="true"
      className="border-theme relative h-16 w-full overflow-hidden rounded-lg border"
    >
      {mode === 'light' && <LightSwatchPane className="size-full" />}
      {mode === 'dark' && <DarkSwatchPane className="size-full" />}
      {mode === 'auto' && (
        <div className="grid size-full grid-cols-2">
          <LightSwatchPane className="size-full" />
          <DarkSwatchPane className="size-full" />
        </div>
      )}
    </div>
  );
}

interface SwatchPaneProps {
  className?: string;
}

function LightSwatchPane({ className }: SwatchPaneProps) {
  return (
    <div
      className={classNames(
        'flex flex-col justify-between bg-purple-50 p-1.5 @md:p-2',
        className,
      )}
    >
      <div className="flex items-center gap-1">
        <span className="bg-primary size-1.5 shrink-0 rounded-full" />
        <span className="h-1.5 w-8 rounded-full bg-purple-200" />
      </div>
      <div className="space-y-1">
        <div className="h-2 w-full rounded bg-white shadow-2xs" />
        <div className="flex gap-1">
          <div className="bg-primary h-1.5 w-5 rounded-full" />
          <div className="bg-secondary h-1.5 w-4 rounded-full" />
        </div>
      </div>
    </div>
  );
}

function DarkSwatchPane({ className }: SwatchPaneProps) {
  return (
    <div
      className={classNames(
        'bg-night flex flex-col justify-between p-1.5 @md:p-2',
        className,
      )}
    >
      <div className="flex items-center gap-1">
        <span className="bg-primary size-1.5 shrink-0 rounded-full" />
        <span className="h-1.5 w-8 rounded-full bg-white/15" />
      </div>
      <div className="space-y-1">
        <div className="h-2 w-full rounded bg-white/10" />
        <div className="flex gap-1">
          <div className="bg-primary h-1.5 w-5 rounded-full" />
          <div className="bg-secondary h-1.5 w-4 rounded-full" />
        </div>
      </div>
    </div>
  );
}
