import {
  useFetcher,
  useNavigate,
  useURLLocation,
} from '@kasperrt/smolter/preact';
import type { RoomType } from '@vibes/models';
import { generatedPlaylistPromptMaxLength } from '@vibes/models/limits';
import { classNames } from '@vibes/shared';
import { AlertCircleIcon, SparklesIcon } from '@vibes/ui/web';
import { useEffect, useRef, useState } from 'preact/compat';
import type { RoomsCreateActionData } from '../../routes/rooms.create/clientAction';
import { generationUrl } from '../../utils/generateRoom';
import { FormSection, PushButton, textField } from './controls';
import { focusRing } from './desktopStyles';

interface DesktopGenerateRoomProps {
  roomType: RoomType;
}

const suggestions: Record<RoomType, string[]> = {
  MUSIC: [
    'Late-night city pop for coding',
    'Sunny Sunday brunch soul',
    'Dark synthwave for a long drive',
  ],
  WATCH: [
    'Classic 90s skate videos',
    'Cosy cooking shows to wind down',
    'Best live jazz sessions',
  ],
};

/** AI room generation: describe a vibe, Zoff builds the room and its playlist. */
export function DesktopGenerateRoom({ roomType }: DesktopGenerateRoomProps) {
  const location = useURLLocation();
  const navigate = useNavigate();
  const fetcher = useFetcher<RoomsCreateActionData>();
  const input = useRef<HTMLInputElement>(null);
  const handled = useRef<RoomsCreateActionData | null>(null);
  const restored: unknown = location.state;
  const [prompt, setPrompt] = useState(
    restored &&
      typeof restored === 'object' &&
      'generationPrompt' in restored &&
      typeof restored.generationPrompt === 'string'
      ? restored.generationPrompt
      : '',
  );
  const focused = new URL(location.href).searchParams.get('ai') === '1';
  const generating = fetcher.state !== 'idle';
  const error =
    fetcher.data && !fetcher.data.generation ? fetcher.data.error : null;

  useEffect(() => {
    if (focused) input.current?.focus();
  }, [focused]);

  useEffect(() => {
    const data = fetcher.data;
    if (!data?.generation || handled.current === data) return;
    handled.current = data;
    void navigate(generationUrl(data.generation));
  }, [fetcher.data, navigate]);

  return (
    <FormSection
      title="Start with AI"
      footer={`Describe a vibe. Zoff names the room and queues its first ${roomType === 'WATCH' ? 'videos' : 'songs'}.`}
      className={classNames(focused && 'desktop-focus-section')}
    >
      <fetcher.Form
        method="post"
        action="/rooms/create"
        className="flex items-center gap-2 px-3 py-2.5"
      >
        <input type="hidden" name="intent" value="generateRoom" />
        <input type="hidden" name="roomType" value={roomType} />
        <span
          aria-hidden="true"
          className="dark:text-primary-light flex size-7 shrink-0 items-center justify-center rounded-md bg-pink-500/15 text-pink-700"
        >
          <SparklesIcon className="size-3.5" />
        </span>
        <input
          ref={input}
          name="prompt"
          aria-label="Describe your room"
          placeholder={suggestions[roomType][0]}
          maxLength={generatedPlaylistPromptMaxLength}
          value={prompt}
          disabled={generating}
          onInput={(event) => setPrompt(event.currentTarget.value)}
          className={textField}
        />
        <PushButton
          type="submit"
          variant="primary"
          disabled={generating || !prompt.trim()}
        >
          {generating && (
            <span className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
          )}
          {generating ? 'Generating…' : 'Generate'}
        </PushButton>
      </fetcher.Form>
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-2.5">
        <span className="text-theme-subtle text-caption mr-0.5">Try</span>
        {suggestions[roomType].map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={generating}
            onClick={() => {
              setPrompt(suggestion);
              input.current?.focus();
            }}
            className={classNames(
              'border-theme text-theme-muted hover:text-theme hover:bg-theme-hover rounded-full border px-2.5 py-0.5 text-caption transition-colors',
              focusRing,
            )}
          >
            {suggestion}
          </button>
        ))}
      </div>
      {error && (
        <p
          role="alert"
          className="text-error flex items-center gap-2 px-3 py-2.5 text-xs"
        >
          <AlertCircleIcon className="size-4 shrink-0" />
          {error}
        </p>
      )}
    </FormSection>
  );
}
