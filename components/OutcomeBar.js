// One bar showing the share of each outcome, with a legend that names every
// part, so the reading never depends on colour alone.
import { outcomeShares } from "@/lib/client/dashboard";

export default function OutcomeBar({ counts }) {
  const parts = outcomeShares(counts);
  if (counts.all === 0) return null;

  return (
    <div className="py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="section-label">Outcome mix</p>
        <p className="text-caption text-steel">{counts.all} submissions</p>
      </div>
      <div
        className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-sm bg-frost"
        role="img"
        aria-label={parts.map((p) => `${p.label} ${p.percent}%`).join(", ")}
      >
        {parts
          .filter((part) => part.count > 0)
          .map((part) => (
            <span
              key={part.key}
              title={`${part.label}: ${part.count} (${part.percent}%)`}
              className={`h-2 transition-[width] duration-500 ease-out first:rounded-l-sm last:rounded-r-sm ${part.className}`}
              style={{ width: `${part.share * 100}%` }}
            />
          ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        {parts.map((part) => (
          <li key={part.key} className="flex items-center gap-2 text-caption">
            <span className={`h-2 w-2 rounded-sm ${part.className}`} aria-hidden="true" />
            <span>{part.label}</span>
            <span className="text-steel">{part.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
