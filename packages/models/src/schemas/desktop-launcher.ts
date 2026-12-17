import * as v from 'valibot';
import { type SourceType, sourceTypeSchema } from './playlist';

/** Native-to-room commands. Only the player can choose the target room. */
export type DesktopLauncherCommand =
  | { action: 'status' }
  | { action: 'search'; query: string; provider?: SourceType }
  | { action: 'item'; id: string }
  | { action: 'add'; value: string }
  | { action: 'skip' };

export interface DesktopLauncherRequest {
  id: number;
  roomId: string;
  expiresAt: number;
  command: DesktopLauncherCommand;
}

/** A short-lived selection handle keeps provider metadata inside the room. */
const desktopLauncherItemSchema = /* @__PURE__ */ v.object({
  id: v.string(),
  title: v.string(),
  publisher: v.string(),
  source: sourceTypeSchema,
  duration: v.string(),
  url: v.optional(v.string()),
  warning: v.optional(v.string()),
});

export const desktopLauncherReplySchema = /* @__PURE__ */ v.union([
  v.object({ error: v.string() }),
  v.object({ message: v.string() }),
  v.object({ room: v.string(), sources: v.array(sourceTypeSchema) }),
  v.object({ room: v.string(), items: v.array(desktopLauncherItemSchema) }),
]);

export type DesktopLauncherItem = v.InferOutput<
  typeof desktopLauncherItemSchema
>;
export type DesktopLauncherReply = v.InferOutput<
  typeof desktopLauncherReplySchema
>;
