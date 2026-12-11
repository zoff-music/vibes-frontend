import {
  type ReleaseNotes as Notes,
  parseReleaseNotes,
} from '@vibes/shared/changelog';
import { Accordion } from '@vibes/ui/web';
import type { ComponentChildren } from 'preact';

interface ReleaseNotesProps {
  children?: ComponentChildren;
  version: string | null;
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
  version,
  notes,
  open = false,
  children,
}: ReleaseNotesProps) {
  const parsed = parseReleaseNotes(notes);
  const sections = sectionKeys.filter((key) => parsed[key].length > 0);

  return (
    <Accordion
      variant="settings"
      open={open}
      title={
        <span className="min-w-0">
          <span className="text-theme text-ui block font-semibold">
            What’s New
          </span>
          {version && (
            <span className="text-theme-muted text-caption mt-0.5 block">
              Zoff Desktop {version}
            </span>
          )}
        </span>
      }
    >
      <div className="text-theme-muted text-ui space-y-3">
        {sections.length === 0 && (
          <p className="leading-relaxed whitespace-pre-wrap">{notes}</p>
        )}
        {sections.map((key) => (
          <div key={key}>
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
      </div>
    </Accordion>
  );
}
