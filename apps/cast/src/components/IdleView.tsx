import { getRoomLabels } from '@vibes/ui/shared';
import React from 'preact/compat';
import { useCast } from './CastProvider';

export const IdleView: React.FC = () => {
  const { statusText, roomInfo } = useCast();
  const labels = getRoomLabels(roomInfo?.roomType ?? 'MUSIC');
  const isWatch = roomInfo?.roomType === 'WATCH';

  return (
    <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-6 px-6 text-center">
      <div className="border-cast-border-strong bg-cast-panel-surface shadow-cast dark:border-cast-border-strong-dark dark:bg-cast-panel-surface-dark dark:shadow-cast-dark w-full rounded-2xl border px-10 py-12">
        <div className="mb-6 flex flex-col items-center gap-3">
          <img
            src={castLogoUrl}
            alt=""
            width={64}
            height={64}
            className="border-cast-border dark:border-cast-border-dark size-16 rounded-2xl border"
          />
          <span className="font-pixel text-text dark:text-dark-text text-4xl tracking-tight normal-case">
            Zoff
          </span>
        </div>
        <p className="text-text dark:text-dark-text text-2xl font-semibold">
          Add a {labels.item} to start {labels.activity}
        </p>
        <p className="text-text-muted dark:text-dark-text-muted mt-2.5 text-base">
          {roomInfo
            ? 'Open the room on your phone to build the queue.'
            : statusText}
        </p>
      </div>

      {roomInfo && (
        <div className="border-cast-border-strong bg-cast-panel-surface shadow-cast dark:border-cast-border-strong-dark dark:bg-cast-panel-surface-dark dark:shadow-cast-dark w-full rounded-2xl border px-8 py-5">
          <p className="text-text dark:text-dark-text text-2xl font-semibold">
            {roomInfo.name}
          </p>
          <div className="text-text-muted dark:text-dark-text-muted mt-2 flex items-center justify-center gap-2">
            <span
              className={
                isWatch
                  ? 'bg-secondary h-2 w-2 rounded-full'
                  : 'bg-primary h-2 w-2 rounded-full'
              }
            />
            <span className="text-sm font-medium tabular-nums">
              {roomInfo.participantCount} active
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

const castLogoUrl = `${import.meta.env.BASE_URL}logo.png`;
