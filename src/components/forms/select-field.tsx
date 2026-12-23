import { ChevronDown } from "lucide-react";
import { Label } from "@/components/ui/label";

type SelectFieldProps = React.ComponentProps<"select"> & {
  id: string;
  label: string;
  options: Record<string, string>;
  /** The empty choice. Leave out when a value is always selected. */
  placeholder?: string;
  errors?: string[];
};

/** Native select: it uses the phone's own picker and works everywhere. */
export function SelectField({
  id,
  label,
  options,
  placeholder,
  errors,
  ...props
}: SelectFieldProps) {
  const error = errors?.[0];

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-12 w-full appearance-none rounded-lg border border-input bg-transparent pr-11 pl-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
          {...props}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {Object.entries(options).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-4 right-3.5 size-4"
          strokeWidth={1.5}
          aria-hidden
        />
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
