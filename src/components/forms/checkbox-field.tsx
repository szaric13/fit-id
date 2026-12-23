type CheckboxFieldProps = Omit<React.ComponentProps<"input">, "type"> & {
  name: string;
  label: string;
  errors?: string[];
};

export function CheckboxField({
  name,
  label,
  errors,
  ...props
}: CheckboxFieldProps) {
  const error = errors?.[0];

  return (
    <div className="grid gap-1.5">
      <div className="flex items-start gap-3">
        <input
          id={name}
          name={name}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : undefined}
          className="mt-1 size-5 shrink-0 accent-primary"
          {...props}
        />
        <label htmlFor={name} className="leading-relaxed">
          {label}
        </label>
      </div>
      {error ? (
        <p id={`${name}-error`} className="pl-8 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
