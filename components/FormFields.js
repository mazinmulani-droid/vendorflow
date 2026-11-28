// Labelled form controls with the same look.
import FieldHint from "@/components/FieldHint";
import Icon from "@/components/Icon";

// live: undefined for ordinary fields, otherwise the instant feedback (or null).
function Field({ id, label, hint, wide, live, children }) {
  return (
    <div className={`min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
      <label htmlFor={id} className="text-body-sm font-normal">
        {label}
      </label>
      <div className="mt-1">{children}</div>
      {live !== undefined && <FieldHint hint={live} />}
      {hint && !live && <p className="mt-1 text-caption text-steel">{hint}</p>}
    </div>
  );
}

export function TextField({ id, label, hint, wide, live, value, onChange, ...input }) {
  return (
    <Field id={id} label={label} hint={hint} wide={wide} live={live}>
      <input
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(id, event.target.value)}
        maxLength={200}
        autoComplete="off"
        className="field"
        {...input}
      />
    </Field>
  );
}

// options: [[value, text], ...]
export function SelectField({ id, label, hint, wide, value, onChange, options }) {
  return (
    <Field id={id} label={label} hint={hint} wide={wide}>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(id, event.target.value)}
        className="field"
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
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-frost py-4">
      <Icon name="file" className={file ? "text-indigo-ink" : "text-smoke"} />
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-body-sm font-normal" id={`${id}-label`}>
          {label}
        </p>
        <p className="break-all text-caption text-steel">
          {file ? file.name : `No file chosen · ${hint}`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        {file && (
          <button type="button" className="link-action" onClick={() => onChange(id, null)}>
            Remove
          </button>
        )}
        <label className="btn-small focus-within:outline-2 focus-within:outline-indigo-ink">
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
      </div>
    </div>
  );
}
