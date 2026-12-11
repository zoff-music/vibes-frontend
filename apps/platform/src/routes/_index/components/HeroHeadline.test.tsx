import { renderToString } from 'preact-render-to-string';
import { expect, test, vi } from 'vitest';
import * as headline from '../hooks/useHeadlineCycle';
import { HeroHeadline } from './HeroHeadline';

vi.mock('framer-motion', () => ({ useReducedMotion: () => false }));
vi.mock('../../../stores/heroShowcaseStore', () => ({
  useHeroShowcaseStore: () => vi.fn(),
}));

test.each([
  { watch: false, phrase: 'Listen to music' },
  { watch: true, phrase: 'Watch videos' },
])(
  'the homepage serves and retains the full "$phrase" heading',
  ({ watch, phrase }) => {
    const render = () =>
      renderToString(<HeroHeadline watch={watch} switching={false} />);
    const initial = render();
    expect(initial.replace(/<[^>]+>/g, '')).toBe(`${phrase} together.`);
    expect(initial).not.toContain('sr-only');

    const cycle = vi.spyOn(headline, 'useHeadlineCycle');
    for (let length = 0; length <= phrase.length; length++) {
      cycle.mockReturnValue({
        text: phrase.slice(0, length),
        index: watch ? 1 : 0,
        typing: true,
      });
      const html = render();
      expect(html.replace(/<[^>]+>/g, '')).toBe(`${phrase} together.`);
      expect(html).toContain(
        'aria-label="Listen to music and watch videos together."',
      );
    }
  },
);
