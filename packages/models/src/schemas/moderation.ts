import * as v from 'valibot';

export const moderationRequestSchema = v.object({
  action: v.picklist(['ban', 'timeout', 'unban']),
  userId: v.string(),
});
export type ModerationRequest = v.InferOutput<typeof moderationRequestSchema>;

export const restrictionSchema = v.object({
  ...moderationRequestSchema.entries,
  name: v.string(),
  expiresAt: v.number(),
  redactedAt: v.number(),
  bannedAt: v.number(),
});
export type RoomRestriction = v.InferOutput<typeof restrictionSchema>;

export const moderationLogSchema = v.array(
  v.object({
    ...moderationRequestSchema.entries,
    id: v.number(),
    roomName: v.string(),
    actorName: v.string(),
    name: v.string(),
    actorId: v.string(),
    roomId: v.string(),
    createdAt: v.number(),
  }),
);
export type ModerationLog = v.InferOutput<typeof moderationLogSchema>;
