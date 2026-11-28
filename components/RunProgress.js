// Shown beside the stages while a run is in progress (or if it failed). The bar
// counts only the stages the server has actually finished.
"use client";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";

// Real time since this panel appeared.
function Elapsed() {
  const [milliseconds, setMilliseconds] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setMilliseconds(Date.now() - started), 100);
    return () => clearInterval(timer);
  }, []);

  return <span>{(milliseconds / 1000).toFixed(1)} s elapsed</span>;
}

export default function RunProgress({ run }) {
  const total = run.stages.length;
  // A stage that ended in an error did run, but did not finish its checks.
  const done = run.stages.filter((s) => s.durationMs !== null && s.status !== "error").length;
  const current = run.stages.find((stage) => stage.status === "running");
  const failed = run.status === "error";

  return (
    <section className="rounded-sm border border-frost p-5 sm:p-6" aria-labelledby="progress-title">
      <p className="section-label">Decision</p>
      <h2 id="progress-title" className="mt-2 flex items-center gap-3 text-heading">
        {!failed && <Icon name="spinner" className="text-indigo-ink" />}
        {failed ? "No decision" : "In progress"}
      </h2>

      {failed ? (
        <p className="callout-alert mt-4" role="alert">
          {run.errorMessage}
        </p>
      ) : (
        <p className="mt-4 text-body">
          {current ? `Checking: ${current.label.toLowerCase()}` : "Starting the next stage"}
        </p>
      )}

      <div
        className="mt-6 h-1 w-full rounded-sm bg-frost"
        role="progressbar"
        aria-label="Stages finished"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
      >
        <div
          className={`h-1 rounded-sm transition-all duration-300 ${failed ? "bg-midnight-ink" : "bg-indigo-ink"}`}
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <p className="mt-2 flex justify-between gap-3 text-caption text-steel">
        <span>
          {done} of {total} stages finished
        </span>
        {!failed && <Elapsed />}
      </p>
    </section>
  );
}
