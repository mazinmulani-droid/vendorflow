// The page for one submission: loads it from the API, runs verification, and
// shows the live or saved run.
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { StatusBadge } from "@/components/Badge";
import DocumentList from "@/components/DocumentList";
import RunHistory from "@/components/RunHistory";
import RunView from "@/components/RunView";
import SubmittedDetails from "@/components/SubmittedDetails";
import { followRun } from "@/lib/client/follow-run";
import { formatDateTime } from "@/lib/client/format";
import { fromSavedRun } from "@/lib/client/run-state";

async function fetchSubmission(id) {
  const response = await fetch(`/api/submissions/${id}`, { cache: "no-store" });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Could not load the submission.");
  return body;
}

export default function SubmissionView({ id, autoRun }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [liveRun, setLiveRun] = useState(null); // the run happening in this window
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState("");
  const [chosenRunId, setChosenRunId] = useState(null); // an earlier run picked from history
  const autoStarted = useRef(false);

  const load = useCallback(async () => {
    try {
      const loaded = await fetchSubmission(id);
      setData(loaded);
      setLoadError("");
      return loaded;
    } catch (error) {
      setLoadError(error.message);
      return null;
    }
  }, [id]);

  const verify = useCallback(
    async (previousRunNumber) => {
      setBusy(true);
      setRunError("");
      setChosenRunId(null);
      try {
        await followRun({ submissionId: id, previousRunNumber, onUpdate: setLiveRun });
      } catch (error) {
        setRunError(error.message);
        setLiveRun(null);
      }
      await load(); // refresh the status, history and saved results
      setBusy(false);
    },
    [id, load]
  );

  useEffect(() => {
    async function start() {
      const loaded = await load();
      // Arriving straight from the form: begin verifying, once.
      if (autoRun && loaded && loaded.runs.length === 0 && !autoStarted.current) {
        autoStarted.current = true;
        router.replace(`/submissions/${id}`, { scroll: false });
        verify(0);
      }
    }
    start();
  }, [id, autoRun, load, router, verify]);

  if (loadError && !data) {
    return (
      <div className="page-column py-16">
        <h1 className="text-heading">This submission could not be shown</h1>
        <p className="mt-4 text-body" role="alert">
          {loadError}
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          <button type="button" className="btn-primary cursor-pointer" onClick={load}>
            Try again
          </button>
          <Link href="/" className="btn-ghost">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return <p className="page-column py-16 text-body">Loading submission…</p>;

  const { submission, documents, runs } = data;
  const latest = runs[0];
  const chosen = runs.find((run) => run.id === chosenRunId);
  const current = liveRun ?? (latest ? fromSavedRun(latest) : null);
  const shown = chosen ? fromSavedRun(chosen) : current;

  return (
    <>
      <section className="page-column py-12">
        <p className="section-label">Submission {submission.referenceCode}</p>
        <h1 className="mt-2 break-words text-heading md:text-heading-lg">
          {submission.legalName || "Unnamed vendor"}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <StatusBadge status={busy ? "processing" : submission.status} />
          <span className="text-body-sm text-steel">
            Submitted {formatDateTime(submission.createdAt)}
          </span>
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary cursor-pointer disabled:cursor-wait disabled:opacity-60"
            disabled={busy}
            onClick={() => verify(latest?.runNumber ?? 0)}
          >
            {busy ? "Verifying…" : latest ? "Run verification again" : "Run verification"}
          </button>
          <Link href="/" className="btn-ghost">
            Back to dashboard
          </Link>
        </div>
        {runError && (
          <p className="mt-4 text-body-sm" role="alert">
            {runError}
          </p>
        )}
      </section>

      <div className="border-t border-frost">
        <div className="page-column py-12">
          {chosen && chosen.id !== latest.id && (
            <p className="mb-8 bg-periwinkle-wash p-4 text-body-sm">
              You are looking at an earlier run. The status above comes from the latest one.
            </p>
          )}
          {shown ? (
            <RunView run={shown} />
          ) : (
            <p className="text-body">This submission has not been verified yet.</p>
          )}
        </div>
      </div>

      {runs.length > 0 && (
        <section className="border-t border-frost">
          <div className="page-column py-12">
            <h2 className="text-heading-sm">Run history</h2>
            <div className="mt-4">
              <RunHistory runs={runs} shownId={shown?.id} onSelect={setChosenRunId} />
            </div>
          </div>
        </section>
      )}

      <section className="border-t border-frost">
        <div className="page-column py-12">
          <h2 className="text-heading-sm">Submitted details</h2>
          <div className="mt-8">
            <SubmittedDetails submission={submission} />
          </div>
          <h2 className="mt-12 text-heading-sm">Documents</h2>
          <div className="mt-4">
            <DocumentList documents={documents} />
          </div>
        </div>
      </section>
    </>
  );
}
