// The dashboard: totals, the submissions table with search and filter, and
// recent runs. Everything shown is read from the database through our API.
"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import RecentRuns from "@/components/RecentRuns";
import StatsCards from "@/components/StatsCards";
import SubmissionsTable from "@/components/SubmissionsTable";
import { countByFilter, filterSubmissions } from "@/lib/client/dashboard";

async function read(path) {
  const response = await fetch(path, { cache: "no-store" });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Could not load the dashboard.");
  return body;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");

  const fetchAll = useCallback(async () => {
    try {
      const [list, recent] = await Promise.all([read("/api/submissions"), read("/api/runs")]);
      setData({ submissions: list.submissions, runs: recent.runs });
      setError("");
    } catch (failure) {
      setError(failure.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    async function start() {
      await fetchAll();
    }
    start();
  }, [fetchAll]);

  function refresh() {
    setLoading(true);
    fetchAll();
  }

  if (!data) {
    return (
      <div className="page-column pb-16">
        {error ? (
          <>
            <p className="text-body" role="alert">
              {error}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn-primary cursor-pointer" onClick={refresh}>
                Try again
              </button>
              <Link href="/submit" className="btn-ghost">
                New vendor
              </Link>
            </div>
          </>
        ) : (
          <p className="text-body">Loading submissions…</p>
        )}
      </div>
    );
  }

  const shown = filterSubmissions(data.submissions, { status, query });

  return (
    <>
      <div className="page-column pb-12">
        <StatsCards counts={countByFilter(data.submissions)} selected={status} onSelect={setStatus} />
      </div>

      <section className="border-t border-frost">
        <div className="page-column py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-heading">Submissions</h2>
            <div className="flex flex-wrap items-end gap-2">
              <label className="text-caption text-steel">
                Search by name or reference
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="mt-1 block w-64 max-w-full rounded-sm border border-lavender-border px-3 py-2.5 text-body-sm text-midnight-ink"
                />
              </label>
              <button type="button" className="btn-ghost cursor-pointer" onClick={refresh}>
                {loading ? "Refreshing…" : "Refresh"}
              </button>
            </div>
          </div>
          {error && (
            <p className="mt-4 text-body-sm" role="alert">
              {error} Showing the last results.
            </p>
          )}
          <div className="mt-6">
            {shown.length > 0 ? (
              <SubmissionsTable items={shown} />
            ) : (
              <p className="text-body-sm">
                {data.submissions.length === 0
                  ? "No submissions yet. Add a vendor to begin."
                  : "No submissions match this filter."}
              </p>
            )}
          </div>
          {data.submissions.length >= 200 && (
            <p className="mt-4 text-caption text-steel">Showing the latest 200 submissions.</p>
          )}
        </div>
      </section>

      <section className="border-t border-frost">
        <div className="page-column py-12">
          <h2 className="text-heading">Recent runs</h2>
          <div className="mt-6">
            <RecentRuns runs={data.runs} />
          </div>
        </div>
      </section>
    </>
  );
}
