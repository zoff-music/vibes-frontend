import { navigationClick } from '@kasperrt/smolter/utils';
import type { MouseEventHandler } from 'preact/compat';
import { isRemotePath } from './platformPaths';

// Link can warm the destination route on intent. Crossing the controller
// boundary also needs the destination's document, root data and stylesheet.
export const followSiteLink: MouseEventHandler<HTMLAnchorElement> = (event) => {
  const link = event.currentTarget;
  if (isRemotePath(location.pathname) === isRemotePath(link.pathname)) return;
  if (!navigationClick(event, link)) return;
  event.preventDefault();
  location.assign(link.href);
};
