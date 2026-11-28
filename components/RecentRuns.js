// Run history across all submissions, newest first.
import Link from "next/link";
import { StageBadge, StatusBadge } from "@/components/Badge";
import { formatDateTime } from "@/lib/client/format";

const seconds = (ms) => (ms === null || ms === undefined ? "" : `${(ms / 1000).toFixed(1)} s`);

export default function RecentRuns({ runs }) {
  if (runs.length === 0) return <p className="text-body-sm">No verification runs yet.</p>;

  return (
    <ul>
      {runs.map((run) => (
        <li
          key={run.id}
          className="grid gap-2 border-t border-frost py-3 md:grid-cols-[170px_1fr_auto] md:items-center"
        >
          <span className="text-caption text-steel">{formatDateTime(run.startedAt)}</span>
          <div className="min-w-0">
            <p className="break-words text-body-sm">
              <Link href={`/submissions/${run.submissionId}`} className="text-indigo-ink underline">
                {run.referenceCode}
              </Link>{" "}
              {run.legalName || "Unnamed vendor"} · run {run.runNumber}
              {run.durationMs !== null && ` · took ${seconds(run.durationMs)}`}
            </p>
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
