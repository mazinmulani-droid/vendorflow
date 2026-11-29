// The outcome of a completed run, why it was reached, and what happens next.
import { SeverityBadge, StatusBadge } from "@/components/Badge";
import { LOCAL_CHECKS_NOTICE } from "@/lib/constants";

const TITLES = { approved: "Approved", pending: "Pending", rejected: "Rejected" };
const ACCENTS = {
  approved: "border-t-indigo-ink",
  pending: "border-t-amethyst-edge",
  rejected: "border-t-midnight-ink",
};

export default function DecisionCard({ run }) {
  return (
    <section
      className={`appear rounded-sm border border-t-2 border-lavender-border p-5 sm:p-6 ${ACCENTS[run.decision]}`}
      aria-labelledby="decision-title"
    >
      <p className="section-label">Decision</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h2 id="decision-title" className="text-heading-lg">
          {TITLES[run.decision]}
        </h2>
        <StatusBadge status={run.decision} />
      </div>
      <p className="mt-4 text-body">{run.summary}</p>

      <dl className="mt-4 border-t border-frost pt-4">
        <dt className="text-caption text-steel">Next action</dt>
        <dd className="mt-1 text-body-lg">{run.nextAction}</dd>
      </dl>

      {run.reasons.length > 0 && (
        <div className="mt-4">
          <h3 className="text-caption text-steel">Why</h3>
          <ul className="mt-1">
            {run.reasons.map((reason, index) => (
              <li key={`${reason.ruleId}-${index}`} className="border-t border-frost py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <SeverityBadge severity={reason.severity} />
                  <span className="text-caption text-steel">{reason.ruleId}</span>
                </div>
                <p className="mt-2 break-words text-body-sm">{reason.message}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="callout mt-4">
        {run.decision === "approved"
          ? LOCAL_CHECKS_NOTICE
          : "This decision uses local checks only. External PAN, GST and bank verification are not integrated in this build."}
      </p>
    </section>
  );
}
