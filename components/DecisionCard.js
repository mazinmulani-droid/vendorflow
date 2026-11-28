// The outcome of a completed run, why it was reached, and what happens next.
import { SeverityBadge, StatusBadge } from "@/components/Badge";
import { LOCAL_CHECKS_NOTICE } from "@/lib/constants";

const TITLES = { approved: "Approved", pending: "Pending", rejected: "Rejected" };

export default function DecisionCard({ run }) {
  return (
    <section
      className="rounded-sm border border-lavender-border p-4 sm:p-8"
      aria-labelledby="decision-title"
    >
      <p className="section-label">Decision</p>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <h2 id="decision-title" className="text-heading md:text-heading-lg">
          {TITLES[run.decision]}
        </h2>
        <StatusBadge status={run.decision} />
      </div>
      <p className="mt-4 text-body-lg">{run.summary}</p>
      <p className="mt-2 text-body">
        <span className="font-normal">Next action:</span> {run.nextAction}
      </p>

      {run.reasons.length > 0 && (
        <div className="mt-8">
          <h3 className="text-body font-normal">Why</h3>
          <ul className="mt-2">
            {run.reasons.map((reason, index) => (
              <li
                key={`${reason.ruleId}-${index}`}
                className="grid gap-2 border-t border-frost py-3 sm:grid-cols-[150px_1fr]"
              >
                <div>
                  <SeverityBadge severity={reason.severity} />
                </div>
                <p className="min-w-0 break-words text-body-sm">
                  <span className="mr-2 text-caption text-steel">{reason.ruleId}</span>
                  {reason.message}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-8 bg-periwinkle-wash p-4 text-body-sm">
        {run.decision === "approved"
          ? LOCAL_CHECKS_NOTICE
          : "This decision uses local checks only. External PAN, GST and bank verification are not integrated in this build."}
      </p>
    </section>
  );
}
