import { expect, it, onTestFinished } from 'vitest';
import '../../index.css';

it('paints the desktop frame only in an empty main window', () => {
  const html = document.documentElement;
  const root = document.createElement('div');
  root.id = 'root';
  document.body.append(root);
  onTestFinished(() => {
    root.remove();
    html.classList.remove('boot-compact');
    delete html.dataset.shell;
  });

  expect(getComputedStyle(root).backgroundImage).toBe('none');

  html.dataset.shell = 'desktop';
  expect(getComputedStyle(root).position).toBe('fixed');
  expect(getComputedStyle(root).backgroundImage).toContain('linear-gradient');

  html.classList.add('boot-compact');
  expect(getComputedStyle(root).backgroundImage).toBe('none');

  html.classList.remove('boot-compact');
  root.append(document.createElement('main'));
  expect(getComputedStyle(root).backgroundImage).toBe('none');
  expect(getComputedStyle(root).position).not.toBe('fixed');
});
