// The page for one submission: loads it from the API, runs verification, and
// shows the live or saved run.
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { StatusBadge } from "@/components/Badge";
import DocumentList from "@/components/DocumentList";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import RunHistory from "@/components/RunHistory";
import RunView from "@/components/RunView";
import SubmittedDetails from "@/components/SubmittedDetails";
import Toast from "@/components/Toast";
import { followRun } from "@/lib/client/follow-run";
import { formatDateTime } from "@/lib/client/format";
import { fromSavedRun } from "@/lib/client/run-state";
import { ENTITY_TYPES, GST_STATES } from "@/lib/validation/reference-data";

async function fetchSubmission(id) {
  const response = await fetch(`/api/submissions/${id}`, { cache: "no-store" });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Could not load the submission.");
  return body;
}

function LoadingState() {
  return (
    <div className="page-column py-12" role="status">
      <span className="sr-only">Loading submission…</span>
      <div className="skeleton h-12 max-w-xl" />
      <div className="skeleton mt-4 h-6 max-w-sm" />
      <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="grid gap-3">
          {[1, 2, 3, 4, 5, 6].map((row) => (
            <div key={row} className="skeleton h-14" />
          ))}
        </div>
        <div className="skeleton order-first h-72 lg:order-none" />
      </div>
    </div>
  );
}

// A section further down the page, with its heading.
function Section({ title, children }) {
  return (
    <section className="border-t border-frost">
      <Reveal className="page-column py-12">
        <h2 className="text-heading-sm">{title}</h2>
        <div className="mt-6">{children}</div>
      </Reveal>
    </section>
  );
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
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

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
      setToast(null);
      try {
        const finished = await followRun({ submissionId: id, previousRunNumber, onUpdate: setLiveRun });
        if (finished.decision) {
          setToast({ decision: finished.decision, text: `Verification finished. ${finished.nextAction}.` });
        }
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

  // The browser tab shows progress, so you can look elsewhere while it runs.
  const watched = busy ? liveRun : null;
  const progress = watched?.stages.filter((stage) => stage.durationMs !== null).length;
  const name = data?.submission.legalName || "Submission";

  useEffect(() => {
    const status = busy
      ? `(${progress ?? 0}/9) Verifying`
      : toast
        ? `${toast.decision[0].toUpperCase()}${toast.decision.slice(1)}`
        : null;
    document.title = status ? `${status} · ${name} — VendorFlow` : `${name} — VendorFlow`;
  }, [busy, progress, toast, name]);

  if (loadError && !data) {
    return (
      <div className="page-column py-16">
        <h1 className="text-heading">This submission could not be shown</h1>
        <p className="callout-alert mt-6 max-w-2xl" role="alert">
          {loadError}
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={load}>
            Try again
          </button>
          <Link href="/" className="btn-ghost">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return <LoadingState />;

  const { submission, documents, runs } = data;
  const latest = runs[0];
  const chosen = runs.find((run) => run.id === chosenRunId);
  const current = liveRun ?? (latest ? fromSavedRun(latest) : null);
  const shown = chosen ? fromSavedRun(chosen) : current;
  const facts = [
    submission.referenceCode,
    ENTITY_TYPES[submission.entityType]?.label,
    GST_STATES[submission.stateCode]?.name,
    `Submitted ${formatDateTime(submission.createdAt)}`,
  ].filter(Boolean);

  return (
    <>
      <section className="hero-surface border-b border-frost">
        <div className="page-column py-8 md:py-12">
          <Link href="/" className="link-action">
            <Icon name="back" />
            Dashboard
          </Link>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div className="min-w-0">
              <h1 className="break-words text-heading md:text-heading-lg">
                {submission.legalName || "Unnamed vendor"}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <StatusBadge status={busy ? "processing" : submission.status} />
                <span className="text-body-sm text-steel">{facts.join(" · ")}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={() => verify(latest?.runNumber ?? 0)}
              >
                {busy ? "Verifying…" : latest ? "Run verification again" : "Run verification"}
              </button>
              <Link href="/submit" className="btn-ghost">
                Submit another
              </Link>
            </div>
          </div>
          {runError && (
            <p className="callout-alert mt-6" role="alert">
              {runError}
            </p>
          )}
          {chosen && chosen.id !== latest.id && (
            <p className="callout mt-6">
              You are looking at an earlier run. The status above comes from the latest one.
            </p>
          )}
        </div>
      </section>

      <Toast toast={toast} onClose={closeToast} />

      {shown ? (
        <RunView run={shown} />
      ) : (
        <p className="page-column py-12 text-body">This submission has not been verified yet.</p>
      )}

      <Section title="Submitted details">
        <SubmittedDetails submission={submission} />
      </Section>
      <Section title="Documents">
        <DocumentList documents={documents} />
      </Section>
      {runs.length > 0 && (
        <Section title="Run history">
          <RunHistory runs={runs} shownId={shown?.id} onSelect={setChosenRunId} />
        </Section>
      )}
    </>
  );
}
