import {
  type ReleaseNotes as Notes,
  parseReleaseNotes,
} from '@vibes/shared/changelog';
import type { ComponentChildren } from 'preact';

interface ReleaseNotesProps {
  children?: ComponentChildren;
  title: string;
  /** CHANGELOG.md notes ("### Features" / "### Fixes" bullets) or plain text. */
  notes: string;
  open?: boolean;
}

const headings: Record<keyof Notes, string> = {
  features: 'New',
  fixes: 'Fixes',
};
const sectionKeys = Object.keys(headings) as (keyof Notes)[];

/** A collapsible "What's New" for one release. */
export function ReleaseNotes({
  title,
  notes,
  open = false,
  children,
}: ReleaseNotesProps) {
  const parsed = parseReleaseNotes(notes);
  const sections = sectionKeys.filter((key) => parsed[key].length > 0);

  return (
    <details
      className="text-theme-muted text-ui px-4"
      {...(open && { open: true })}
    >
      <summary className="focus-visible:outline-primary text-theme cursor-pointer rounded py-2.5 font-medium">
        {title}
      </summary>
      {sections.length === 0 && (
        <p className="pb-3 leading-relaxed whitespace-pre-wrap">{notes}</p>
      )}
      {sections.map((key) => (
        <div key={key} className="pb-3">
          <h3 className="text-theme text-caption font-semibold">
            {headings[key]}
          </h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 leading-relaxed">
            {parsed[key].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
      {children}
    </details>
  );
}
