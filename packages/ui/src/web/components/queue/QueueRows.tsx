import type { PlaylistItem } from '@vibes/shared';
import { Component } from 'preact';
import { QueueRow, type QueueRowContent } from './QueueRow';

interface QueueRowsProps extends QueueRowContent {
  items: PlaylistItem[];
  range: { start: number; end: number };
  focusedItemId?: string | null;
  instant: boolean;
  votingPlaylistItemId?: string;
  onRemove?: (id: string) => void;
  onVote?: (id: string) => void;
  isAdmin?: boolean;
}

interface QueueRowsState {
  items: PlaylistItem[];
  rows: PlaylistItem[];
  exiting: Set<string>;
}

export class QueueRows extends Component<QueueRowsProps, QueueRowsState> {
  override state: QueueRowsState = { items: [], rows: [], exiting: new Set() };
  private mounted = false;

  static override getDerivedStateFromProps(
    { items, range, instant }: QueueRowsProps,
    previous: QueueRowsState,
  ): QueueRowsState | null {
    if (items === previous.items && !(instant && previous.exiting.size)) {
      return null;
    }

    const exiting = new Set<string>();
    let rows = items;
    if (!instant && previous.rows.length) {
      // Keep a removed visible row in its old slot until its exit finishes.
      // Offscreen rows can leave immediately. A vote only changes the keyed order.
      const ids = new Set(items.map((item) => item.id));
      const end = Math.min(range.end, previous.rows.length);
      for (let index = Math.max(0, range.start); index < end; index++) {
        const row = previous.rows[index];
        if (ids.has(row.id)) continue;

        if (!exiting.size) rows = items.slice();
        rows.splice(index, 0, row);
        exiting.add(row.id);
      }
    }

    return { items, rows, exiting };
  }

  override componentDidMount() {
    this.mounted = true;
  }

  private finishExit = (id: string) => {
    this.setState((state) => {
      if (!state.exiting.has(id)) return null;
      const exiting = new Set(state.exiting);
      exiting.delete(id);
      return { exiting, rows: state.rows.filter((row) => row.id !== id) };
    });
  };

  override render() {
    const {
      Item,
      rowClassName,
      range,
      focusedItemId,
      instant,
      onRemove,
      onVote,
      isAdmin,
      votingPlaylistItemId,
    } = this.props;
    const { rows, exiting } = this.state;
    return rows.map((item, index) => {
      const visible = index >= range.start && index < range.end;
      const focused = focusedItemId === item.id;
      const active = visible || focused;
      return (
        <QueueRow
          key={item.id}
          Item={Item}
          rowClassName={rowClassName}
          item={item}
          position={active ? index + 1 : 0}
          total={active ? rows.length : 0}
          visible={visible}
          focused={focused}
          instant={instant}
          entering={visible && this.mounted}
          exiting={exiting.has(item.id)}
          onExitComplete={this.finishExit}
          isVoting={votingPlaylistItemId === item.id}
          {...(active && onRemove && { onRemove })}
          {...(active && onVote && { onVote })}
          {...(isAdmin !== undefined && { isAdmin })}
        />
      );
    });
  }
}
