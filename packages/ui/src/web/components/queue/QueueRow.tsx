import type { PlaylistItem } from '@vibes/shared';
import { createRef, PureComponent } from 'preact/compat';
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

const present = { opacity: 1, transform: 'none' };

export class QueueRow extends PureComponent<QueueRowProps> {
  private row = createRef<HTMLLIElement>();
  private exit?: Animation;

  override componentDidMount() {
    const { entering, instant } = this.props;
    if (!entering || instant) return;
    this.row.current?.animate?.(
      [{ opacity: 0, transform: 'translateY(14px) scale(0.96)' }, present],
      { duration: 200, easing: 'ease-out' },
    );
  }

  override componentDidUpdate(previous: QueueRowProps) {
    const { item, position, visible, instant, exiting, onExitComplete } =
      this.props;
    const row = this.row.current;
    if (previous.exiting && !exiting) this.exit?.cancel();
    if (exiting && !previous.exiting) {
      if (!row?.animate || instant) {
        onExitComplete(item.id);
        return;
      }
      this.exit = row.animate(
        [present, { opacity: 0, transform: 'translateY(-14px) scale(0.96)' }],
        { duration: 160, easing: 'ease-out', fill: 'forwards' },
      );
      this.exit.onfinish = () => onExitComplete(item.id);
    }

    if (
      instant ||
      exiting ||
      !visible ||
      !previous.visible ||
      previous.position === position
    )
      return;

    // Rows have a fixed height. Animate only rows that moved, without
    // measuring the list. Add deltas so rapid updates continue mid-slide.
    const delta = (previous.position - position) * 100;
    row?.animate?.(
      [{ transform: `translateY(${delta}%)` }, { transform: 'translateY(0)' }],
      { duration: 300, easing: 'ease-out', composite: 'add' },
    );
  }

  override componentWillUnmount() {
    this.exit?.cancel();
  }

  override render() {
    const {
      item,
      position,
      total,
      visible,
      focused,
      isVoting,
      exiting,
      onVote,
      onRemove,
      isAdmin,
    } = this.props;
    return (
      <li
        ref={this.row}
        data-queue-row={item.id}
        {...(position > 0 && {
          'aria-posinset': position,
          'aria-setsize': total,
        })}
        className="h-[4.875rem] [content-visibility:auto] [&_article]:h-full [&:has(+li:focus-within)_article]:border-b-transparent [&:has(+li:hover)_article]:border-b-transparent [&>div]:h-full"
        {...(exiting && { inert: true })}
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
      </li>
    );
  }
}
