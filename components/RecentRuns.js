// Run history across all submissions, newest first.
import Link from "next/link";
import { StageBadge, StatusBadge } from "@/components/Badge";
import { formatDateTime } from "@/lib/client/format";

const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;

export default function RecentRuns({ runs }) {
  if (runs.length === 0) return <p className="text-body-sm">No verification runs yet.</p>;

  return (
    <ul className="border-t border-frost">
      {runs.map((run) => (
        <li
          key={run.id}
          className="relative grid gap-x-6 gap-y-2 border-b border-frost py-4 hover:bg-mist md:grid-cols-[180px_1fr_auto] md:items-center"
        >
          <span className="text-caption text-steel">{formatDateTime(run.startedAt)}</span>
          <div className="min-w-0">
            <Link
              href={`/submissions/${run.submissionId}`}
              className="break-words text-body-sm font-normal after:absolute after:inset-0 hover:text-indigo-ink"
            >
              {run.legalName || "Unnamed vendor"}
            </Link>
            <span className="ml-2 text-caption text-steel">
              {run.referenceCode} · run {run.runNumber}
              {run.durationMs !== null && ` · ${seconds(run.durationMs)}`}
            </span>
            {run.summary && <p className="mt-1 text-body-sm">{run.summary}</p>}
          </div>
          <div>
            {run.decision ? (
              <StatusBadge status={run.decision} />
            ) : (
              <StageBadge status={run.status === "running" ? "running" : "error"} />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
