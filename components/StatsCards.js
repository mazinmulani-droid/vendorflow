// Large totals by outcome, with no card around them. Selecting one filters the
// table below.
import CountUp from "@/components/CountUp";
import { FILTERS } from "@/lib/client/dashboard";

export default function StatsCards({ counts, selected, onSelect }) {
  return (
    <ul className="grid grid-cols-2 md:grid-cols-5">
      {FILTERS.map(([filter, label]) => {
        const active = selected === filter;
        return (
          <li key={filter} className="border-b border-frost md:border-b-0 md:border-r md:last:border-r-0">
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(filter)}
              className={`w-full cursor-pointer border-t-2 px-4 py-6 text-left transition-colors hover:bg-mist md:px-6 md:py-8 ${
                active ? "border-indigo-ink bg-mist" : "border-transparent"
              }`}
            >
              <span className="block text-heading-lg md:text-display">
                <CountUp value={counts[filter]} />
              </span>
              <span className={`mt-2 block text-body-sm ${active ? "text-indigo-ink" : "text-steel"}`}>
                {filter === "all" ? "All submissions" : label}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
