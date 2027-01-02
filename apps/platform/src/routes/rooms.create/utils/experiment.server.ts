import { splitAudience } from '@vibes/tracker/server';

const assign = splitAudience('start-v1');

export function roomStartExperiment(request: Request) {
  const previous = request.headers
    .get('cookie')
    ?.match(/(?:^|;\s*)zoff_start_v1=(a|b)(?:;|$)/)?.[1];
  const { bucket, headers } = assign(
    request,
    previous === 'a' || previous === 'b' ? previous : undefined,
  );
  const variants = { a: 'control', b: 'shortcut', '': '' } as const;
  return { variant: variants[bucket], headers };
}
