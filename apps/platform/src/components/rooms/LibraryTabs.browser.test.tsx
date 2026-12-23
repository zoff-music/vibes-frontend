import { type ComponentChildren, render } from 'preact';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import '../../index.css';
import { LibraryTabs } from './LibraryTabs';
import { RoomTypeLinks } from './RoomTypeLinks';

vi.mock('@kasperrt/smolter/preact', () => ({
  Link: ({
    to,
    children,
    className,
  }: {
    to: string;
    children: ComponentChildren;
    className: string;
  }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

const root = document.createElement('div');

afterEach(() => {
  render(null, root);
  root.remove();
});

it.each([320, 390, 640, 1280])(
  'fits the Discover controls at %i px without shrinking the hit areas',
  async (width) => {
    await page.viewport(width, 820);
    document.body.append(root);
    const select = vi.fn();
    render(
      <div className="flex flex-col gap-3 px-3">
        <LibraryTabs
          label="Room library section"
          selected="discover"
          onSelect={select}
          tabs={[
            { id: 'discover', label: 'Discover' },
            { id: 'recent', label: 'Recent', count: 27 },
            { id: 'favourites', label: 'Favourites', count: 12 },
            { id: 'mine', label: 'My Rooms', count: 2 },
          ]}
        />
        <RoomTypeLinks
          selected={'MUSIC'}
          href={(type) => (type ? `?type=${type}` : '/rooms/explore')}
        />
      </div>,
      root,
    );
    const groups = root.querySelectorAll('[role="tablist"], nav');
    expect(groups).toHaveLength(2);
    for (const group of groups) {
      expect(group.getBoundingClientRect().height).toBe(width < 768 ? 50 : 44);
      expect(group.scrollWidth).toBeLessThanOrEqual(group.clientWidth);
      for (const target of group.querySelectorAll('button,a')) {
        expect(getComputedStyle(target).fontSize).toBe(
          width < 768 ? '13px' : '12px',
        );
        expect(target.getBoundingClientRect().height).toBe(
          width < 768 ? 44 : 34,
        );
        expect(target.scrollWidth).toBeLessThanOrEqual(target.clientWidth);
        expect(target.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
      }
    }
    const discover = page.getByRole('tab', { name: 'Discover' }).element();
    discover.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(select).toHaveBeenCalledWith('recent');
    expect(document.activeElement).toBe(discover.nextElementSibling);
  },
);
