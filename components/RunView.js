// A run: its nine stages and, once finished, the decision and vendor message.
// Used both for the run happening now and for saved runs.
import DecisionCard from "@/components/DecisionCard";
import FollowUpMessage from "@/components/FollowUpMessage";
import StageCard from "@/components/StageCard";

const HEADINGS = {
  completed: "All stages finished",
  error: "The run did not finish",
};

export default function RunView({ run }) {
  const done = run.stages.filter((stage) => stage.durationMs !== null).length;
  const heading =
    HEADINGS[run.status] ?? `Verifying: ${done} of ${run.stages.length} stages finished`;

  return (
    <div className="grid gap-12">
      <section aria-labelledby="run-title">
        <p className="section-label">
          {run.runNumber ? `Verification run ${run.runNumber}` : "Verification run"}
        </p>
        <h2 id="run-title" className="mt-2 text-heading-sm" role="status">
          {heading}
        </h2>
        <p className="mt-2 text-body-sm text-steel">
          {run.pacingMs > 0 &&
            `Pacing on: a ${run.pacingMs / 1000} s pause is added between stages so you can follow. `}
          Stage times are for the checks only.
        </p>
        {run.reconnected && (
          <p className="mt-2 text-body-sm text-steel">
            The live connection was interrupted, so these results are read from the saved run.
          </p>
        )}
        {run.errorMessage && (
          <p className="mt-4 rounded-sm border border-midnight-ink p-4 text-body-sm" role="alert">
            {run.errorMessage}
          </p>
        )}
        <ol className="mt-4 border-t border-frost">
          {run.stages.map((stage) => (
            // Keyed by run too, so opening and closing resets for each run.
            <StageCard key={`${run.id}-${stage.key}`} stage={stage} />
          ))}
        </ol>
      </section>

      {run.status === "completed" && (
        <>
          <DecisionCard run={run} />
          {run.followUp && (
            <FollowUpMessage followUp={run.followUp} internalNotes={run.internalNotes} />
          )}
        </>
      )}
    </div>
  );
}
