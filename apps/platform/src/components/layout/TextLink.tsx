import { Link } from '@kasperrt/smolter/preact';
import type { ReactNode } from 'preact/compat';

interface TextLinkProps {
  to: string;
  children: ReactNode;
}

export function TextLink({ to, children }: TextLinkProps) {
  return (
    <Link
      to={to}
      prefetch="intent"
      className="text-theme focus-visible:ring-secondary rounded underline underline-offset-4 hover:no-underline focus-visible:ring-2 focus-visible:outline-none"
    >
      {children}
    </Link>
  );
}
