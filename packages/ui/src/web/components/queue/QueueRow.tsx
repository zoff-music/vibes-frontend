import { type PlaylistItem } from '@vibes/shared';
import { m as motion } from 'framer-motion';
import React from 'preact/compat';
import { QueueItem } from './QueueItem';

interface QueueRowProps {
  item: PlaylistItem;
  position: number;
  total: number;
  visible: boolean;
  focused: boolean;
  instant: boolean;
  isVoting: boolean;
  entering: boolean;
  exiting: boolean;
  onExitComplete: (id: string) => void;
  onRemove?: (id: string) => void;
  onVote?: (id: string) => void;
  isAdmin?: boolean;
}

const rowVariants = {
  present: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.96, y: -14, transition: { duration: 0.16 } },
};

export const QueueRow = React.memo(function QueueRow({
  item,
  position,
  total,
  visible,
  focused,
  instant,
  isVoting,
  entering,
  exiting,
  onExitComplete,
  onVote,
  onRemove,
  isAdmin,
}: QueueRowProps) {
  const animate = visible && !instant;
  return (
    <motion.li
      data-queue-row={item.id}
      {...(position > 0 && {
        'aria-posinset': position,
        'aria-setsize': total,
      })}
      className="h-[4.875rem] [content-visibility:auto] [&_article]:h-full [&:has(+li:focus-within)_article]:border-b-transparent [&:has(+li:hover)_article]:border-b-transparent [&>div]:h-full"
      layout={animate ? 'position' : false}
      initial={entering && animate ? { opacity: 0, scale: 0.96, y: 14 } : false}
      animate={exiting ? 'exit' : 'present'}
      variants={rowVariants}
      {...(exiting && {
        inert: true,
        onAnimationComplete: (variant) => {
          if (variant === 'exit') onExitComplete(item.id);
        },
      })}
      transition={{
        type: 'spring',
        stiffness: 420,
        damping: 34,
        opacity: { duration: animate ? 0.16 : 0 },
        layout: { duration: animate ? 0.3 : 0, ease: 'easeOut' },
      }}
    >
      <QueueItem
        playlistItem={item}
        active={visible || focused}
        position={position}
        isVoting={isVoting}
        {...(onRemove && { onRemove })}
        {...(onVote && { onVote })}
        {...(isAdmin !== undefined && { isAdmin })}
      />
    </motion.li>
  );
});
