// Labelled form controls with the same look.
const CONTROL =
  "mt-1 w-full rounded-sm border border-lavender-border bg-pure-white px-3 py-2.5 text-body";

function Field({ id, label, hint, children }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-body-sm font-normal">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-caption text-steel">{hint}</p>}
    </div>
  );
}

export function TextField({ id, label, hint, value, onChange, ...input }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <input
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(id, event.target.value)}
        maxLength={200}
        autoComplete="off"
        className={CONTROL}
        {...input}
      />
    </Field>
  );
}

// options: [[value, text], ...]
export function SelectField({ id, label, hint, value, onChange, options }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(id, event.target.value)}
        className={CONTROL}
      >
        <option value="">Select…</option>
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function FileField({ id, label, hint, file, onChange }) {
  return (
    <div className="min-w-0 border-t border-frost py-4">
      <p className="text-body-sm font-normal" id={`${id}-label`}>
        {label}
      </p>
      {hint && <p className="mt-1 text-caption text-steel">{hint}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="btn-ghost cursor-pointer focus-within:outline-2 focus-within:outline-indigo-ink">
          {file ? "Replace file" : "Choose file"}
          <input
            type="file"
            className="sr-only"
            accept=".pdf,.png,.jpg,.jpeg"
            aria-describedby={`${id}-label`}
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              if (chosen) onChange(id, chosen);
              event.target.value = ""; // lets the same file be chosen again
            }}
          />
        </label>
        <span className="min-w-0 break-all text-body-sm">{file ? file.name : "No file chosen"}</span>
        {file && (
          <button
            type="button"
            className="cursor-pointer text-body-sm text-indigo-ink underline"
            onClick={() => onChange(id, null)}
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
