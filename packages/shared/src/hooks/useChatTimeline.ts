import type { RoomMessage, RoomRestriction } from '@vibes/models';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const retainedMessageLimit = 500;
const rememberedMessageLimit = 1000;

export function useChatTimeline(
  roomId: string,
  enabled: boolean,
  restrictions?: RoomRestriction[],
) {
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const seen = useRef(new Set<string>());
  const joinedAt = useRef(Date.now());
  useEffect(() => {
    setMessages([]);
    setUnread(0);
    setOpen(false);
    seen.current.clear();
    joinedAt.current = enabled && roomId ? Date.now() : 0;
  }, [roomId, enabled]);
  const receive = useCallback(
    (message: RoomMessage) => {
      if (!enabled || seen.current.has(message.id)) return;

      seen.current.add(message.id);

      if (seen.current.size > rememberedMessageLimit) {
        const oldest = seen.current.values().next().value;

        if (oldest) seen.current.delete(oldest);
      }

      setMessages((current) =>
        [...current, message].slice(-retainedMessageLimit),
      );

      if (!open && message.createdAt > joinedAt.current)
        setUnread((count) => Math.min(count + 1, retainedMessageLimit));
    },
    [enabled, open],
  );
  const selectChat = useCallback((next: boolean) => {
    setOpen(next);

    if (next) setUnread(0);
  }, []);

  const visibleMessages = useMemo(() => {
    if (!restrictions?.length) return messages;
    const byUser = new Map(restrictions.map((item) => [item.userId, item]));
    return messages.map((message) => {
      const item = byUser.get(message.userId);
      if (
        !item ||
        message.kind !== 'chat' ||
        (message.createdAt > item.redactedAt &&
          item.action !== 'ban' &&
          message.createdAt >= item.expiresAt)
      )
        return message;
      return {
        ...message,
        text: 'these messages has been redacted',
        name:
          item.action === 'ban' || message.createdAt <= item.bannedAt
            ? 'BANNED'
            : message.name,
      };
    });
  }, [messages, restrictions]);
  return {
    messages: visibleMessages,
    open: open && enabled,
    unread,
    receive,
    selectChat,
  };
}
