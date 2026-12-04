import type { PlaylistItem } from '@vibes/shared';
import { Component, type ComponentChildren, type RefObject } from 'preact';

interface QueueFocusProps {
  items: PlaylistItem[];
  listRef: RefObject<HTMLOListElement | null>;
  children: ComponentChildren;
}

// Moving a focused DOM node can scroll its new position into view. Release
// focus just before the reorder and restore the same control after the move.
export class QueueFocus extends Component<QueueFocusProps> {
  override getSnapshotBeforeUpdate() {
    const control = document.activeElement;
    if (!(control instanceof HTMLElement)) return null;
    const row = control.closest('[data-queue-row]');
    if (!row || !this.props.listRef.current?.contains(row)) return null;
    const index = Number(row.getAttribute('aria-posinset')) - 1;
    if (this.props.items[index]?.id === row.getAttribute('data-queue-row'))
      return null;

    control.blur();
    return control;
  }

  override componentDidUpdate(
    _props: unknown,
    _state: unknown,
    control: HTMLElement | null,
  ) {
    if (control?.isConnected && document.activeElement === document.body)
      control.focus({ preventScroll: true });
  }

  render() {
    return this.props.children;
  }
}
