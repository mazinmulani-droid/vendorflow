// One-click demo submissions with synthetic data, for the happy path and each
// edge case. They only fill in the form: nothing is sent until you submit it.
import { StatusBadge } from "@/components/Badge";
import BaselineNotice from "@/components/BaselineNotice";
import { SCENARIOS } from "@/lib/samples/scenarios";

export default function ScenarioPicker({ selected, onSelect }) {
  const needsBaseline = SCENARIOS.find((scenario) => scenario.key === selected)?.needsBaseline;

  return (
    <section aria-labelledby="scenarios-title">
      <h2 id="scenarios-title" className="text-heading-sm">
        Load a sample submission
      </h2>
      <p className="mt-2 max-w-3xl text-body-sm">
        All names and numbers are invented. Each load creates new identifiers, so a demo can be
        repeated. E3 and E6 compare against the approved baseline vendor, Northwind.
      </p>
      <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {SCENARIOS.map((scenario) => {
          const active = selected === scenario.key;
          return (
            <li key={scenario.key}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(scenario.key)}
                className={`flex h-full w-full cursor-pointer flex-col items-start gap-3 rounded-sm border p-4 text-left transition-[background-color,border-color,transform] duration-150 ${
                  active
                    ? "border-indigo-ink bg-periwinkle-wash"
                    : "border-frost hover:-translate-y-0.5 hover:border-lavender-border hover:bg-mist"
                }`}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="text-caption text-steel">
                    {scenario.code}
                    {active ? " · loaded" : ""}
                  </span>
                  <StatusBadge status={scenario.expected} />
                </span>
                <span className="text-body">{scenario.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-caption text-steel">The label on each sample is its expected outcome.</p>
      {needsBaseline && <BaselineNotice />}
    </section>
  );
}
