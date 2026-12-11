import {
  changelogReactionRequestSchema,
  changelogReactionsSchema,
} from '@vibes/models';
import { is } from 'valibot';
import { expect, test } from 'vitest';

test.each(['👏', '👩🏽‍🚀', '🫱🏽‍🫲🏿', '🇳🇴', '#️⃣', '❤', '❤️', '\u{1FAEB}'])(
  'the request and response accept %s as one release reaction',
  (emoji) => {
    expect(is(changelogReactionRequestSchema, { emoji })).toBe(true);
    expect(
      is(changelogReactionsSchema, { selected: emoji, counts: { [emoji]: 1 } }),
    ).toBe(true);
  },
);

test.each(['', '1', 'hello', '🪩👏', '👏\n'])(
  'the request rejects %j',
  (emoji) => {
    expect(is(changelogReactionRequestSchema, { emoji })).toBe(false);
  },
);
