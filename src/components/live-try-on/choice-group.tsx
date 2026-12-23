"use client";

type ChoiceGroupProps = {
  legend: string;
  name: string;
  options: { value: string; label: string; swatch?: string; note?: string }[];
  value: string;
  onChange: (value: string) => void;
};

/** Radio buttons that look like the size tiles on the product page. */
export function ChoiceGroup({
  legend,
  name,
  options,
  value,
  onChange,
}: ChoiceGroupProps) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value: option, label, swatch, note }) => (
          <label
            key={option}
            className="relative flex min-h-11 cursor-pointer items-center gap-2 border px-3 py-2 text-sm has-checked:border-foreground has-checked:bg-sand has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={option === value}
              onChange={() => onChange(option)}
              // Covers the whole tile, so that every part of it can be pressed.
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {swatch ? (
              <span
                className="size-4 border border-foreground/30"
                style={{ background: swatch }}
                aria-hidden
              />
            ) : null}
            <span>
              {label}
              {note ? <span className="block text-xs">{note}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
