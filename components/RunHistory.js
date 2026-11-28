// Every verification run of one submission. Choosing one shows its stages and
// decision as they were recorded.
import { StageBadge, StatusBadge } from "@/components/Badge";
import { formatDateTime } from "@/lib/client/format";

export default function RunHistory({ runs, shownId, onSelect }) {
  return (
    <ul>
      {runs.map((run) => (
        <li key={run.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-frost py-3">
          <span className="text-body-sm font-normal">Run {run.runNumber}</span>
          <span className="min-w-0 flex-1 basis-56 text-body-sm">
            {formatDateTime(run.startedAt)} · rules {run.rulesVersion}
          </span>
          {run.decision ? (
            <StatusBadge status={run.decision} />
          ) : (
            <StageBadge status={run.status === "running" ? "running" : "error"} />
          )}
          <button
            type="button"
            aria-pressed={run.id === shownId}
            onClick={() => onSelect(run.id)}
            className="btn-ghost cursor-pointer aria-pressed:bg-periwinkle-wash"
          >
            {run.id === shownId ? "Showing" : "View"}
          </button>
        </li>
      ))}
    </ul>
  );
}
