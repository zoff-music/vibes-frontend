import type { ReactNode } from 'preact/compat';

interface ExperimentProps {
  variant: string;
  when: string;
  children: ReactNode;
}

/** Only render the assigned branch. Assignment comes from serialized loader
 * data so the server and the first client render have exactly the same tree. */
export function Experiment({ variant, when, children }: ExperimentProps) {
  if (variant !== when) return null;
  return <>{children}</>;
}
