// A run: the stage timeline on the left and the outcome beside it, then the
// vendor message. Used for the run happening now and for saved runs.
import DecisionCard from "@/components/DecisionCard";
import FollowUpMessage from "@/components/FollowUpMessage";
import RunProgress from "@/components/RunProgress";
import StageCard from "@/components/StageCard";

const HEADINGS = {
  completed: "All stages finished",
  error: "The run did not finish",
};

export default function RunView({ run }) {
  const done = run.stages.filter((stage) => stage.durationMs !== null).length;
  const heading =
    HEADINGS[run.status] ?? `Verifying: ${done} of ${run.stages.length} stages finished`;
  const completed = run.status === "completed";

  return (
    <>
      <div className="page-column grid items-start gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_420px]">
        <section aria-labelledby="run-title" className="min-w-0">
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
            <p className="callout mt-4">
              The live connection was interrupted, so these results are read from the saved run.
            </p>
          )}
          <ol className="mt-8">
            {run.stages.map((stage, index) => (
              // Keyed by run too, so opening and closing resets for each run.
              <StageCard
                key={`${run.id}-${stage.key}`}
                stage={stage}
                isLast={index === run.stages.length - 1}
              />
            ))}
          </ol>
        </section>

        {/* First on phones, so the outcome is visible without scrolling past the stages. */}
        <aside className="order-first min-w-0 lg:sticky lg:top-24 lg:order-none lg:max-h-[calc(100vh-120px)] lg:overflow-y-auto">
          {completed ? <DecisionCard run={run} /> : <RunProgress run={run} />}
        </aside>
      </div>

      {completed && run.followUp && (
        <div className="border-t border-frost">
          <div className="page-column py-12 md:py-16">
            <FollowUpMessage followUp={run.followUp} internalNotes={run.internalNotes} />
          </div>
        </div>
      )}
    </>
  );
}
