import './tizen.css';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { QrCode } from './qr-code';

it('draws the join code at TV resolution and replaces it when the room changes', async ({
  onTestFinished,
}) => {
  const root = document.createElement('div');
  document.body.append(root);
  onTestFinished(() => render(null, root));
  onTestFinished(() => root.remove());
  const encode = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL');
  onTestFinished(() => encode.mockRestore());
  const show = async (id: string) => {
    await act(() => render(<QrCode value={`https://zoff.me/${id}`} />, root));
    const code = page
      .getByRole('img', { name: 'Scan to join this Zoff room' })
      .element();
    if (!(code instanceof HTMLCanvasElement))
      throw new Error('Expected a QR canvas');
    expect(code.width).toBe(176);
    expect(code.height).toBe(176);
    expect(code.getBoundingClientRect().width).toBe(
      root.firstElementChild?.getBoundingClientRect().width,
    );
    return code.getContext('2d')?.getImageData(0, 0, code.width, code.height)
      .data;
  };
  const first = await show('morning');
  expect(first).toBeDefined();
  const next = await show('night');
  expect(next?.some((byte, i) => byte !== first?.[i])).toBe(true);
  expect(encode).not.toHaveBeenCalled();
});
