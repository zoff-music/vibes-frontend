import { classNames } from '@vibes/shared';
import { ContentTransition } from '@vibes/ui/web';
import { useState } from 'preact/compat';
import { MusicDemo } from '../seo/MusicDemo';
import { useShowcaseMotion } from '../seo/useShowcaseMotion';
import { RoomModeScene } from './showcase/RoomModeScene';

interface RoomModePreviewProps {
  watch?: boolean;
  autoplay?: boolean;
}

export function RoomModePreview({
  watch = false,
  autoplay = true,
}: RoomModePreviewProps) {
  const [hostMode, setHostMode] = useState(false);
  const { ref, state, actions } = useShowcaseMotion(autoplay);

  return (
    <MusicDemo
      elementRef={ref}
      label="Who leads the room?"
      detail="One shared timeline, two ways to play."
      paused={state.paused}
      onToggle={actions.toggle}
      caption={
        hostMode
          ? 'The host’s play, pause and skip lead everyone.'
          : watch
            ? 'The videos keep going as people come and go.'
            : 'The queue keeps going as people come and go.'
      }
    >
      <div className="p-4 sm:p-5">
        <p className="text-theme-muted mb-2.5 text-xs font-medium">Room mode</p>
        <fieldset
          className="border-theme bg-theme grid grid-cols-2 gap-1 rounded-xl border p-1"
          aria-label="Compare playback modes"
        >
          {modes.map((mode) => {
            const selected = mode.host === hostMode;
            return (
              <button
                key={mode.label}
                type="button"
                onClick={() => setHostMode(mode.host)}
                aria-pressed={selected}
                className={classNames(
                  'focus-visible:ring-secondary flex min-h-16 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-lg px-3.5 py-2.5 text-left transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none',
                  selected
                    ? 'bg-theme-elevated text-theme shadow-xs'
                    : 'text-theme-muted hover:text-theme',
                )}
              >
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  <span
                    aria-hidden="true"
                    className={classNames(
                      'size-1.5 rounded-full transition-colors',
                      selected && !mode.host && 'bg-secondary',
                      selected && mode.host && 'bg-primary',
                      !selected && 'bg-theme-muted/35',
                    )}
                  />
                  {mode.label}
                </span>
                <span className="text-theme-muted text-xs leading-snug">
                  {mode.host
                    ? 'The host’s player leads.'
                    : watch
                      ? 'Keeps videos playing together.'
                      : 'Plays music around the clock.'}
                </span>
              </button>
            );
          })}
        </fieldset>
        <div className="border-theme mt-5 border-t pt-5">
          <ContentTransition transitionKey={String(hostMode)}>
            <RoomModeScene
              hostMode={hostMode}
              playing={state.playing}
              watch={watch}
            />
          </ContentTransition>
        </div>
      </div>
    </MusicDemo>
  );
}

const modes = [
  { host: false, label: 'Server mode' },
  { host: true, label: 'Host mode' },
] as const;
