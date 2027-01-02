import {
  generatedPlaylistPromptMaxLength,
  roomNameMaxLength,
} from '@vibes/models/limits';
import { classNames } from '@vibes/shared';
import {
  ArrowRightIcon,
  Button,
  GenerativeInput,
  SparklesIcon,
} from '@vibes/ui/web';
import type { RefObject } from 'preact/compat';
import { RoomSuggestionList } from '../../../components/rooms/RoomSuggestionList';
import { useExperience } from '../../../hooks/useExperience';
import { useHomeGeneration } from '../../../hooks/useHomeGeneration';
import { useRoomSuggestions } from '../../../hooks/useRoomSuggestions';

interface HomeEntryControlsProps {
  active: boolean;
  pending: boolean;
  enabled: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onToggle: () => void;
  onGenerate: () => void;
  onJoinRoom: (roomId?: string) => void;
  onStartSession: () => void;
  onRestoreGeneration: (prompt: string) => void;
}

export function HomeEntryControls({
  active: inputActive,
  pending,
  enabled,
  inputRef,
  value,
  placeholder,
  onChange,
  onToggle,
  onGenerate,
  onJoinRoom,
  onStartSession,
  onRestoreGeneration,
}: HomeEntryControlsProps) {
  const roomType = useExperience();
  const generation = useHomeGeneration(roomType, onRestoreGeneration);
  const generating = generation.generating;
  const active = inputActive || generating;
  const suggestions = useRoomSuggestions({
    value,
    enabled: !active && !pending,
    onSelect: (room) => onJoinRoom(room.id),
  });

  const submit = () => {
    if (generating || pending) return;
    if (!active) {
      if (value.trim()) onJoinRoom();
      else onStartSession();
      return;
    }
    if (!value.trim()) return;
    onGenerate();
    generation.submit(value.trim());
  };
  const roomLabel = value.trim() ? 'Join room' : 'Start a room';
  const label = pending ? 'Joining…' : active ? 'Generate room' : roomLabel;

  return (
    <section
      aria-label={active ? 'Generate a playlist' : 'Join a room'}
      data-nosnippet=""
      className="border-theme bg-theme-surface relative grid min-w-0 grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-1.5 rounded-2xl border p-1.5 shadow-md max-[360px]:grid-cols-[minmax(0,1fr)_5rem] sm:grid-cols-[minmax(0,1fr)_clamp(7rem,15vw,11rem)] sm:gap-2 sm:p-2 max-sm:[&_.generative-field]:h-11 max-md:[&_.generative-field>span[aria-hidden]:first-child:not(.absolute)]:hidden max-sm:[&_input]:px-2"
    >
      <div
        className="min-w-0 sm:relative"
        onFocusIn={suggestions.onFocusIn}
        onFocusOut={suggestions.onFocusOut}
      >
        <GenerativeInput
          active={active}
          enabled={enabled && active}
          prefix="zoff.me/"
          disabled={generating || pending}
          hideLabel
          inputRef={inputRef}
          value={value}
          placeholder={placeholder}
          maxLength={
            active ? generatedPlaylistPromptMaxLength : roomNameMaxLength
          }
          onChange={onChange}
          onToggle={onToggle}
          onSubmit={submit}
          {...(!active && { combobox: suggestions })}
        />
        <RoomSuggestionList suggestions={suggestions} variant="web" />
      </div>
      <Button
        data-measure="primary"
        aria-label={generating ? 'Generating…' : label}
        onClick={submit}
        disabled={pending || generating || (active && !value.trim())}
        variant="primary"
        size="large"
        contentAlignment="between"
        className={classNames(
          'relative h-11! w-full gap-1 overflow-hidden bg-[#bf005c]! px-1! text-white! sm:h-12! sm:px-2! lg:px-4! dark:bg-[#ff4096]! dark:text-[#210723]!',
          active &&
            !generating &&
            'motion-safe:animate-generative-action disabled:bg-[#ebc4dc]! disabled:text-[#5b1840]! disabled:opacity-100! dark:disabled:bg-[#693256]! dark:disabled:text-[#ffe2f1]!',
          generating &&
            'disabled:opacity-100 motion-safe:animate-ai-button-glow',
        )}
      >
        {active && !generating && (
          <span
            aria-hidden="true"
            className="motion-safe:animate-generative-action-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-linear-to-r from-transparent via-white/10 to-transparent opacity-0 dark:via-white/35"
          />
        )}
        {generating && (
          <span
            aria-hidden="true"
            className="motion-safe:animate-ai-button-shimmer absolute inset-y-0 w-1/3 bg-linear-to-r from-transparent via-white/10 to-transparent dark:via-white/35"
          />
        )}
        <span className="sr-only" aria-live="polite">
          {generating ? 'Generating…' : label}
        </span>
        <span
          aria-hidden="true"
          className="relative block h-5 min-w-0 flex-1 text-center leading-5 whitespace-nowrap lg:text-left"
        >
          <span
            className={classNames(
              'absolute inset-0 transition-opacity duration-150 motion-reduce:transition-none',
              active ? 'opacity-0' : 'opacity-100 delay-150',
            )}
          >
            <span className="max-[360px]:hidden">
              {pending ? 'Joining…' : roomLabel}
            </span>
            <span className="hidden max-[360px]:inline">
              {pending ? 'Joining…' : value.trim() ? 'Join' : 'Start'}
            </span>
          </span>
          <span
            className={classNames(
              'absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none',
              active ? 'opacity-100 delay-150' : 'opacity-0',
            )}
          >
            {generating ? 'Generating…' : 'Generate'}
            {!generating && <span className="hidden sm:inline"> room</span>}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="relative hidden size-5 shrink-0 lg:grid"
        >
          <SparklesIcon
            className={classNames(
              'col-start-1 row-start-1 size-5 transition-[opacity,transform] duration-700 motion-reduce:transition-none',
              active
                ? 'rotate-0 scale-100 opacity-100 delay-150'
                : '-rotate-90 scale-50 opacity-0',
            )}
          />
          <ArrowRightIcon
            className={classNames(
              'col-start-1 row-start-1 size-5 transition-[opacity,transform] duration-300 motion-reduce:transition-none',
              active
                ? 'translate-x-3 scale-75 opacity-0'
                : 'translate-x-0 scale-100 opacity-100',
            )}
          />
        </span>
      </Button>
    </section>
  );
}
