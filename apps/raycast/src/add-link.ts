import type { LaunchProps } from '@raycast/api';
import { perform } from './perform';

export default function AddLink({
  arguments: { link },
}: LaunchProps<{ arguments: { link: string } }>) {
  return perform(['add', link.trim()]);
}
