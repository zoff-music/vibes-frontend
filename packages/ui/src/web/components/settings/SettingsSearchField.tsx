import type { RefObject } from 'preact';
import { SearchField } from '../SearchField';

interface SettingsSearchFieldProps {
  listId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  resultsVisible: boolean;
  activeId: string;
  onInput: (value: string) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onClear: () => void;
}

export function SettingsSearchField({
  listId,
  inputRef,
  query,
  resultsVisible,
  activeId,
  onInput,
  onKeyDown,
  onClear,
}: SettingsSearchFieldProps) {
  return (
    <SearchField
      compact
      inputRef={inputRef}
      value={query}
      label="Search settings"
      clearLabel="Clear settings search"
      combobox={{ listId, activeId, expanded: resultsVisible }}
      onInput={onInput}
      onKeyDown={onKeyDown}
      onClear={onClear}
    >
      <kbd className="border-theme bg-theme-elevated text-theme-subtle text-2xs mr-1 hidden shrink-0 rounded border px-1.5 py-0.5 font-mono sm:inline">
        /
      </kbd>
    </SearchField>
  );
}
