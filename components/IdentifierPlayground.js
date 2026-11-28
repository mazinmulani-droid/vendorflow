// "Try the rules live": type a PAN and GSTIN and see the real rule results at
// once. Nothing is sent anywhere or saved.
"use client";
import { useState } from "react";
import { SeverityBadge } from "@/components/Badge";
import { checkIdentifiers, PLAYGROUND_SAMPLES } from "@/lib/client/live-checks";

export default function IdentifierPlayground() {
  const [values, setValues] = useState({
    pan: PLAYGROUND_SAMPLES[0].pan,
    gstin: PLAYGROUND_SAMPLES[0].gstin,
  });
  const checks = checkIdentifiers(values);
  const problems = checks.filter((c) => ["FIX", "BLOCK"].includes(c.severity)).length;
  const unchecked = checks.filter((c) => c.severity === "SKIPPED").length;
  const verdict =
    problems > 0
      ? `${problems} problem${problems === 1 ? "" : "s"} found`
      : unchecked > 0
        ? "Waiting for complete values"
        : "Both pass these checks";

  const edit = (name) => (event) =>
    setValues((current) => ({ ...current, [name]: event.target.value.toUpperCase() }));

  return (
    <section className="rounded-sm border border-lavender-border p-5 sm:p-6" aria-labelledby="try-title">
      <p className="section-label">Try the rules live</p>
      <h2 id="try-title" className="mt-2 text-heading-sm">
        Edit one character and watch
      </h2>

      <div className="mt-4 flex flex-wrap gap-2">
        {PLAYGROUND_SAMPLES.map((sample) => {
          const active = values.pan === sample.pan && values.gstin === sample.gstin;
          return (
            <button
              key={sample.key}
              type="button"
              aria-pressed={active}
              className="btn-small aria-pressed:bg-periwinkle-wash"
              onClick={() => setValues({ pan: sample.pan, gstin: sample.gstin })}
            >
              {sample.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[2fr_3fr]">
        <label className="text-caption text-steel">
          PAN
          <input value={values.pan} onChange={edit("pan")} maxLength={10} spellCheck={false} className="field mt-1" />
        </label>
        <label className="text-caption text-steel">
          GSTIN
          <input value={values.gstin} onChange={edit("gstin")} maxLength={15} spellCheck={false} className="field mt-1" />
        </label>
      </div>

      <p className="mt-4 text-body" role="status">
        {verdict}
      </p>
      <ul className="mt-2">
        {checks.map((check) => (
          <li
            // The key includes the result, so a change of result animates in.
            key={`${check.ruleId}-${check.severity}`}
            className="appear flex items-center justify-between gap-3 border-t border-frost py-2"
            title={check.message}
          >
            <span className="min-w-0 text-body-sm">
              {check.label}
              <span className="ml-2 text-caption text-steel">{check.ruleId}</span>
            </span>
            <SeverityBadge severity={check.severity} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-caption text-steel">
        Runs in your browser with the same rule code the server uses. Format and consistency only:
        nothing is looked up.
      </p>
    </section>
  );
}
