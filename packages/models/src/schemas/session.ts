import * as v from 'valibot';
import { displayNameMaxLength } from '../limits';
import { restrictionSchema } from './moderation';
import { objectInputSchema } from './object-input';
import { roomV2Schema } from './room';

export const roomUserSchema = /* @__PURE__ */ v.object({
  id: v.string(),
  nickname: v.optional(v.nullable(v.string())),
  isAdmin: v.boolean(),
  joinedAt: v.string(),
  lastSeenAt: v.string(),
});

export type RoomUser = v.InferOutput<typeof roomUserSchema>;

export const roomMemberSchema = /* @__PURE__ */ v.object({
  userId: v.string(),
  name: v.string(),
  isAdmin: v.boolean(),
  isModerator: v.boolean(),
  isHost: v.boolean(),
});

export type RoomMember = v.InferOutput<typeof roomMemberSchema>;

export const roomMembersSchema = /* @__PURE__ */ v.object({
  members: v.array(roomMemberSchema),
  restrictions: v.optional(v.array(restrictionSchema)),
  castReceivers: v.number(),
});
export type RoomMembers = v.InferOutput<typeof roomMembersSchema>;

export const sessionResponseV2Schema = /* @__PURE__ */ v.object({
  userId: v.string(),
  sessionId: v.string(),
  nickname: v.optional(v.nullable(v.string())),
  isAdmin: v.boolean(),
  room: roomV2Schema,
});

export type SessionResponseV2 = v.InferOutput<typeof sessionResponseV2Schema>;

export const createSessionRequestSchema = /* @__PURE__ */ v.pipe(
  objectInputSchema,
  v.object({
    nickname: v.optional(v.string()),
    password: v.optional(v.string()),
  }),
);

export type CreateSessionRequest = v.InferOutput<
  typeof createSessionRequestSchema
>;

export const sessionProfileSchema = /* @__PURE__ */ v.object({
  name: v.string(),
});

export type SessionProfile = v.InferOutput<typeof sessionProfileSchema>;

export const mcpKeyStatusSchema = /* @__PURE__ */ v.object({
  active: v.boolean(),
});

export type McpKeyStatus = v.InferOutput<typeof mcpKeyStatusSchema>;

export const mcpKeySchema = /* @__PURE__ */ v.object({
  key: v.pipe(v.string(), v.nonEmpty()),
  expiresAt: v.string(),
});

export type McpKey = v.InferOutput<typeof mcpKeySchema>;

export const updateSessionProfileRequestSchema = /* @__PURE__ */ v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, 'Enter a name.'),
    v.maxLength(displayNameMaxLength, 'Names can be at most 30 characters.'),
  ),
});

export type UpdateSessionProfileRequest = v.InferOutput<
  typeof updateSessionProfileRequestSchema
>;
