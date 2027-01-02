import type { RoomType } from '@vibes/models';
import { generatedPlaylistPromptMaxLength } from '@vibes/models/limits';
import { classNames } from '@vibes/shared';
import {
  AlertCircleIcon,
  FormSection,
  PushButton,
  SparklesIcon,
  textField,
} from '@vibes/ui/web';
import { useEffect, useRef, useState } from 'preact/compat';
import { useWindowLocation } from '../hooks/useWindowLocation';
import { generateRoom } from '../requests/createRoom';
import { focusRing } from '../utils/desktopStyles';
import { navigate } from '../utils/navigation';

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
  const location = useWindowLocation();
  const input = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<AbortController | null>(null);
  const focused = location.searchParams.get('ai') === '1';
  useEffect(() => () => current.current?.abort(), []);
  async function generate() {
    if (!prompt.trim() || generating) return;
    const controller = new AbortController();
    current.current = controller;
    setGenerating(true);
    setError(null);
    const result = await generateRoom(
      prompt.trim(),
      roomType,
      controller.signal,
    );
    if (controller.signal.aborted) return;
    setGenerating(false);
    if (result.id)
      navigate(`/${encodeURIComponent(result.id)}`, { replace: true });
    else setError(result.error ?? 'Could not generate a room.');
  }

  useEffect(() => {
    if (focused) input.current?.focus();
  }, [focused]);

  return (
    <FormSection
      title="Start with AI"
      footer={`Describe a vibe. Zoff names the room and queues its first ${roomType === 'WATCH' ? 'videos' : 'songs'}.`}
      className={classNames(focused && 'desktop-focus-section')}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void generate();
        }}
        className="flex items-center gap-2 px-3 py-2.5"
      >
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
      </form>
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
