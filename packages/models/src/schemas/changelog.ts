import * as v from 'valibot';

export const changelogEmojis = ['👏', '💜', '🪩', '🫠'] as const;
export const changelogEmojiSchema = /* @__PURE__ */ v.picklist(changelogEmojis);
export type ChangelogEmoji = v.InferOutput<typeof changelogEmojiSchema>;

export const changelogReactionRequestSchema = /* @__PURE__ */ v.object({
  emoji: changelogEmojiSchema,
});

export const changelogReactionsSchema = /* @__PURE__ */ v.object({
  selected: v.nullable(changelogEmojiSchema),
  counts: v.record(v.string(), v.number()),
});
export type ChangelogReactions = v.InferOutput<typeof changelogReactionsSchema>;
