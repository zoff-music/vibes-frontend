import emojiRegex from 'emoji-regex';
import * as v from 'valibot';

export function isChangelogEmoji(value: string): boolean {
  return emojiRegex().exec(value)?.[0] === value;
}

export const changelogEmojiSchema = /* @__PURE__ */ v.pipe(
  v.string(),
  v.check(isChangelogEmoji, 'Enter one emoji.'),
);
export type ChangelogEmoji = v.InferOutput<typeof changelogEmojiSchema>;

export const changelogReactionRequestSchema = /* @__PURE__ */ v.object({
  emoji: changelogEmojiSchema,
});

export const changelogReactionsSchema = /* @__PURE__ */ v.object({
  selected: v.nullable(v.string()),
  counts: v.record(v.string(), v.number()),
});
export type ChangelogReactions = v.InferOutput<typeof changelogReactionsSchema>;
