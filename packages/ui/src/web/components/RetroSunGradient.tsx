import { classNames } from '@vibes/shared';

interface RetroSunGradientProps {
  id: string;
  watch?: boolean;
}

export function RetroSunGradient({ id, watch = false }: RetroSunGradientProps) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop
        offset="0%"
        stopColor={watch ? '#c4c8ff' : '#ffe8a3'}
        className={classNames(
          watch && '[stop-color:#7964b5] dark:[stop-color:#c4c8ff]',
        )}
      />
      <stop
        offset="24%"
        stopColor={watch ? '#78d4f5' : '#ffb574'}
        className={classNames(
          watch && '[stop-color:#3486b2] dark:[stop-color:#78d4f5]',
        )}
      />
      <stop offset="48%" stopColor="#ff6b9b" />
      <stop offset="70%" stopColor="#f336a4" />
      <stop offset="100%" stopColor="#ac42d5" />
    </linearGradient>
  );
}
