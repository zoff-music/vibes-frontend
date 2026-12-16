import { issueReportLink } from '@vibes/ui/shared';
import { render } from 'preact';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '../../index.css';
import { searchDesktopSettings } from '../../utils/desktopSettings';
import { AboutSettings } from './AboutSettings';

const root = document.createElement('div');

afterEach(() => {
  render(null, root);
  root.remove();
});

it('finds the public issue form from desktop Settings even outside a room', async () => {
  document.body.append(root);
  render(<AboutSettings />, root);
  const report = page.getByRole('link', { name: /Report an issue/ });
  await expect.element(report).toHaveAttribute('href', issueReportLink.href);
  await expect.element(report).toHaveAttribute('target', '_blank');
  expect(report.element().getAttribute('rel')).toContain('noreferrer');
  for (const query of ['bug', 'report an issue', 'feedback']) {
    const [result] = searchDesktopSettings(query, false);
    expect(result?.tab).toBe('about');
    expect(result?.id).toBe(report.element().id);
  }
});
