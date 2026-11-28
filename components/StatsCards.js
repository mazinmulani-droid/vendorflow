// Large totals by outcome. Selecting one filters the table below.
import { FILTERS } from "@/lib/client/dashboard";

export default function StatsCards({ counts, selected, onSelect }) {
  return (
    <ul className="grid grid-cols-2 gap-2 md:grid-cols-5">
      {FILTERS.map(([filter, label]) => (
        <li key={filter}>
          <button
            type="button"
            aria-pressed={selected === filter}
            onClick={() => onSelect(filter)}
            className={`w-full cursor-pointer rounded-sm border p-4 text-left hover:bg-frost ${
              selected === filter ? "border-indigo-ink bg-periwinkle-wash" : "border-frost"
            }`}
          >
            <span className="block text-heading-lg">{counts[filter]}</span>
            <span className="mt-2 block text-body-sm text-steel">
              {filter === "all" ? "Submissions" : label}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
