import type { RoomMessage } from '@vibes/models';
import { chatMessageMaxLength } from '@vibes/models/limits';
import { classNames } from '@vibes/shared';
import { type FormEvent, useEffect, useRef, useState } from 'preact/compat';
import { ArrowRightIcon } from '../icons';
import { Button } from './Button';
import { ChatMessageLine } from './ChatMessageLine';
import { ScrollButton } from './ScrollButton';

interface ChatConversationProps {
  messages: RoomMessage[];
  restriction?: string;
  onName?: (userId: string, name: string, trigger: HTMLButtonElement) => void;
  onSend: (text: string) => Promise<boolean>;
  error?: string;
  sending?: boolean;
  active: boolean;
  loading?: boolean;
  /** Dense desktop composer: control-sized input and send button. */
  compact?: boolean;
}

export function ChatConversation({
  restriction = '',
  onName,
  messages,
  onSend,
  active,
  error,
  sending = false,
  loading = false,
  compact = false,
}: ChatConversationProps) {
  const [draft, setDraft] = useState('');
  const nearBottom = useRef(true);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const latestMessageId = messages[messages.length - 1]?.id;

  useEffect(() => {
    if (
      !active ||
      !nearBottom.current ||
      !latestMessageId ||
      !conversationRef.current
    )
      return;

    conversationRef.current.scrollTop = conversationRef.current.scrollHeight;
  }, [latestMessageId, active]);

  useEffect(() => {
    if (active) inputRef.current?.focus({ preventScroll: true });
  }, [active]);

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (restriction || sending || !draft.trim()) return;

    const sent = await onSend(draft.trim());

    if (sent) setDraft('');
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={conversationRef}
        onScroll={(event) => {
          const element = event.currentTarget;
          nearBottom.current =
            element.scrollHeight - element.scrollTop - element.clientHeight <
            80;
          setShowScrollBottom(!nearBottom.current);
        }}
        role="log"
        aria-label="Room conversation"
        aria-live="polite"
        className="min-h-0 flex-1 [scrollbar-gutter:stable] overflow-y-auto overscroll-contain px-1 pt-1 pb-3"
      >
        <div className="flex min-h-full flex-col justify-end [&>p]:shrink-0">
          {messages.length === 0 && loading && (
            <div className="space-y-3 py-3">
              <div aria-hidden="true" className="space-y-2">
                <div className="bg-theme-surface h-3 w-40 max-w-full rounded-full" />
                <div className="bg-theme-surface h-3 w-24 rounded-full" />
              </div>
              <p role="status" className="text-theme-muted text-sm">
                Connecting to chat…
              </p>
            </div>
          )}
          {messages.length === 0 && !loading && !error && (
            <p
              className={classNames(
                'text-theme-muted py-3',
                compact ? 'text-ui text-center' : 'text-sm',
              )}
            >
              No recent messages. Say hi to the room!
            </p>
          )}
          {messages.map((message) => (
            <ChatMessageLine
              key={message.id}
              message={message}
              {...(onName && { onName })}
            />
          ))}
        </div>
      </div>

      {showScrollBottom && (
        <div className="flex shrink-0 justify-center py-2">
          <ScrollButton
            direction="bottom"
            onClick={() => {
              const conversation = conversationRef.current;
              if (!conversation) return;
              conversation.scrollTop = conversation.scrollHeight;
              nearBottom.current = true;
              setShowScrollBottom(false);
            }}
          />
        </div>
      )}

      {error && (
        <p role="status" className="text-theme-muted py-2 text-sm">
          {error}
        </p>
      )}
      <form
        onSubmit={sendMessage}
        className={classNames(
          'border-theme flex shrink-0 items-end gap-2 border-t',
          compact ? 'pt-2' : 'bg-theme/90 pt-3 pb-1',
        )}
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">Room message</span>
          <input
            ref={inputRef}
            disabled={Boolean(restriction)}
            value={restriction || draft}
            enterKeyHint="send"
            onInput={(event) => setDraft(event.currentTarget.value)}
            placeholder="Send a message…"
            maxLength={chatMessageMaxLength}
            className={classNames(
              'border-theme bg-theme-surface text-theme placeholder:text-theme-subtle focus:border-secondary focus:ring-secondary/25 w-full border focus:ring-2 focus:outline-none disabled:opacity-50',
              compact
                ? 'text-ui h-8 rounded-md px-2.5'
                : 'h-12 rounded-full px-4 text-base',
            )}
          />
        </label>
        <Button
          type="submit"
          disabled={Boolean(restriction) || sending || !draft.trim()}
          size="icon"
          aria-label="Send message"
          className={classNames(
            compact ? 'size-8! rounded-md!' : 'h-12! w-12!',
          )}
        >
          <ArrowRightIcon
            className={classNames(compact ? 'size-4' : 'h-5 w-5')}
          />
        </Button>
      </form>
    </div>
  );
}
