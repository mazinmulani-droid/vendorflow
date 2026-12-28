// The dashboard: totals, the submissions table with search and filter, and
// recent runs. Everything shown is read from the database through our API.
"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import LiveIndicator from "@/components/LiveIndicator";
import OutcomeBar from "@/components/OutcomeBar";
import Reveal from "@/components/Reveal";
import RecentRuns from "@/components/RecentRuns";
import StatsCards from "@/components/StatsCards";
import SubmissionsTable from "@/components/SubmissionsTable";
import { countByFilter, filterSubmissions, FILTERS, newIds, toCsv } from "@/lib/client/dashboard";

const PAGE_SIZE = 10;
const RUNS_SHOWN = 6;
const REFRESH_MS = 20_000;

async function read(path) {
  const response = await fetch(path, { cache: "no-store" });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Could not load the dashboard.");
  return body;
}

// Saves the rows as a file. The first character tells Excel the text is UTF-8.
function downloadCsv(items) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(items)], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "submissions.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function LoadingState() {
  return (
    <div className="page-column py-12" role="status">
      <span className="sr-only">Loading submissions…</span>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {FILTERS.map(([filter]) => (
          <div key={filter} className="skeleton h-28" />
        ))}
      </div>
      <div className="mt-12 grid gap-3">
        {[1, 2, 3, 4, 5].map((row) => (
          <div key={row} className="skeleton h-14" />
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [allRuns, setAllRuns] = useState(false);
  const [fresh, setFresh] = useState([]); // submissions that appeared since the last refresh
  const previous = useRef(null);

  const fetchAll = useCallback(async () => {
    try {
      const [list, recent] = await Promise.all([read("/api/submissions"), read("/api/runs")]);
      setFresh(newIds(previous.current, list.submissions));
      previous.current = list.submissions;
      setData({ submissions: list.submissions, runs: recent.runs, updatedAt: Date.now() });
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

    // Refresh now and then, but only while someone can see the page.
    const refreshIfVisible = () => {
      if (!document.hidden) fetchAll();
    };
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [fetchAll]);

  function refresh() {
    setLoading(true);
    fetchAll();
  }

  // Changing what is shown starts again from the first page.
  function choose(filter) {
    setStatus(filter);
    setLimit(PAGE_SIZE);
  }

  function search(text) {
    setQuery(text);
    setLimit(PAGE_SIZE);
  }

  if (!data) {
    if (!error) return <LoadingState />;
    return (
      <div className="page-column py-12">
        <p className="callout-alert max-w-2xl" role="alert">
          {error}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={refresh}>
            Try again
          </button>
          <Link href="/submit" className="btn-ghost">
            New vendor
          </Link>
        </div>
      </div>
    );
  }

  const matching = filterSubmissions(data.submissions, { status, query });
  const visible = matching.slice(0, limit);
  const filtered = status !== "all" || query.trim() !== "";
  const runs = allRuns ? data.runs : data.runs.slice(0, RUNS_SHOWN);

  return (
    <>
      <section aria-label="Totals by outcome" className="border-b border-frost">
        <div className="page-column">
          <StatsCards counts={countByFilter(data.submissions)} selected={status} onSelect={choose} />
          <div className="border-t border-frost">
            <OutcomeBar counts={countByFilter(data.submissions)} />
          </div>
        </div>
      </section>

      <section>
        <div className="page-column py-12 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-heading">Submissions</h2>
              <div className="mt-2">
                <LiveIndicator key={data.updatedAt} updatedAt={data.updatedAt} offline={Boolean(error)} />
              </div>
              <p className="mt-2 text-body-sm text-steel" role="status">
                {matching.length === 0
                  ? "Nothing to show"
                  : `Showing ${visible.length} of ${matching.length}`}
                {filtered && " matching your filter"}
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <label className="relative min-w-0 flex-1 sm:w-80 sm:flex-none">
                <span className="sr-only">Search by vendor name or reference</span>
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-indigo-ink"
                />
                <input
                  type="search"
                  value={query}
                  placeholder="Search name or reference"
                  onChange={(event) => search(event.target.value)}
                  className="field pl-10"
                />
              </label>
              {filtered && (
                <button
                  type="button"
                  className="btn-small"
                  onClick={() => {
                    choose("all");
                    setQuery("");
                  }}
                >
                  Clear filter
                </button>
              )}
              <button type="button" className="btn-small" onClick={refresh}>
                {loading ? "Refreshing…" : "Refresh"}
              </button>
              {matching.length > 0 && (
                <button type="button" className="btn-small" onClick={() => downloadCsv(matching)}>
                  Download CSV
                </button>
              )}
            </div>
          </div>
          {error && (
            <p className="callout-alert mt-4" role="alert">
              {error} Showing the last results.
            </p>
          )}
          <div className="mt-6">
            {visible.length > 0 ? (
              <SubmissionsTable items={visible} fresh={fresh} />
            ) : (
              <p className="callout">
                {data.submissions.length === 0
                  ? "No submissions yet. Add a vendor to begin."
                  : "No submissions match this filter."}
              </p>
            )}
          </div>
          {matching.length > visible.length && (
            <button type="button" className="btn-ghost mt-6" onClick={() => setLimit(limit + PAGE_SIZE)}>
              Show {Math.min(PAGE_SIZE, matching.length - visible.length)} more
            </button>
          )}
          {data.submissions.length >= 200 && (
            <p className="mt-4 text-caption text-steel">Only the latest 200 submissions are listed.</p>
          )}
        </div>
      </section>

      <section className="border-t border-frost">
        <Reveal className="page-column py-12 md:py-16">
          <h2 className="text-heading">Recent runs</h2>
          <div className="mt-6">
            <RecentRuns runs={runs} />
          </div>
          {data.runs.length > RUNS_SHOWN && (
            <button type="button" className="link-action mt-4" onClick={() => setAllRuns(!allRuns)}>
              {allRuns ? "Show fewer runs" : `Show ${data.runs.length} recent runs`}
              <Icon name="chevron" />
            </button>
          )}
        </Reveal>
      </section>
    </>
  );
}
