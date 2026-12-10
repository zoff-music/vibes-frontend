import { classNames } from '@vibes/shared';
import { type ChangeEvent, useId } from 'preact/compat';

interface SegmentedControlOption {
  value: string;
  label: string;
}

interface SegmentedControlProps {
  label: string;
  name?: string;
  value: string;
  options: readonly SegmentedControlOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function SegmentedControl({
  label,
  name,
  value,
  options,
  onChange,
  disabled = false,
}: SegmentedControlProps) {
  const id = useId();
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.currentTarget.value);
  };

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="border-theme bg-theme-surface grid auto-cols-fr grid-flow-col gap-1 rounded-xl border p-1">
        {options.map((option) => (
          <label key={option.value} className="relative min-w-0">
            <input
              type="radio"
              name={name ?? id}
              value={option.value}
              checked={value === option.value}
              onChange={handleChange}
              className="peer sr-only"
            />
            <span
              className={classNames(
                'flex min-h-9 cursor-pointer items-center justify-center rounded-lg px-3.5 py-1.5 text-center text-xs font-medium transition-all duration-150',
                'peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-secondary peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-theme',
                'peer-disabled:cursor-wait peer-disabled:opacity-60',
                value === option.value
                  ? 'border border-theme-strong bg-theme-elevated text-theme shadow-xs'
                  : 'border border-transparent text-theme-muted hover:text-theme',
              )}
            >
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
