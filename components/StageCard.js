// One stage on the run timeline: marker, status, measured time and results.
// Results that need attention are shown straight away; the rest on request.
"use client";
import { useState } from "react";
import { SeverityBadge, StageBadge, StatusBadge } from "@/components/Badge";
import Icon from "@/components/Icon";

const NEEDS_ATTENTION = ["BLOCK", "FIX", "REVIEW"];

// The decision stage is labelled with the outcome rather than passed or failed.
const DECISIONS = { passed: "approved", warning: "pending", failed: "rejected" };

// The square marker beside each stage: [icon, style].
const MARKERS = {
  passed: ["check", "border-lavender-border bg-periwinkle-wash text-indigo-ink"],
  warning: ["alert", "border-amethyst-edge bg-pure-white text-indigo-ink"],
  failed: ["cross", "border-midnight-ink bg-midnight-ink text-pure-white"],
  error: ["alert", "border-midnight-ink bg-midnight-ink text-pure-white"],
  skipped: ["dash", "border-dashed border-smoke bg-pure-white text-steel"],
  not_run: ["dash", "border-dashed border-smoke bg-pure-white text-steel"],
  running: ["spinner", "border-indigo-ink bg-pure-white text-indigo-ink"],
};

// Most important results first.
const ORDER = ["BLOCK", "FIX", "REVIEW", "INFO", "SKIPPED", "PASS"];
const byImportance = (a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity);

function Marker({ stage }) {
  const [icon, style] = MARKERS[stage.status] ?? [null, "border-frost bg-pure-white text-steel"];
  return (
    <span
      className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-sm border text-body-sm ${style}`}
    >
      {icon ? <Icon name={icon} /> : stage.order}
    </span>
  );
}

function CheckRow({ check }) {
  return (
    <li className="grid gap-2 border-t border-frost py-3 sm:grid-cols-[140px_1fr]">
      <div>
        <SeverityBadge severity={check.severity} />
      </div>
      <div className="min-w-0">
        <p className="text-body-sm font-normal">
          {check.label}
          {check.ruleId && <span className="ml-2 text-caption text-steel">{check.ruleId}</span>}
        </p>
        <p className="mt-1 break-words text-body-sm">{check.message}</p>
      </div>
    </li>
  );
}

function summarise(checks) {
  const count = (...severities) => checks.filter((c) => severities.includes(c.severity)).length;
  return [
    [count("PASS"), "passed"],
    [count(...NEEDS_ATTENTION), "need attention"],
    [count("SKIPPED"), "not checked"],
  ]
    .filter(([number]) => number > 0)
    .map(([number, words]) => `${number} ${words}`)
    .join(" · ");
}

export default function StageCard({ stage, isLast }) {
  const [showAll, setShowAll] = useState(false);
  const isDecision = stage.key === "decision";
  const sorted = [...stage.checks].sort(byImportance);
  const flagged = isDecision ? [] : sorted.filter((c) => NEEDS_ATTENTION.includes(c.severity));
  const visible = showAll ? sorted : flagged;
  const hidden = sorted.length - flagged.length;
  const finished = stage.durationMs !== null;
  const waiting = stage.status === "waiting" || stage.status === "not_run";

  return (
    <li className="relative grid grid-cols-[32px_1fr] gap-x-4 pb-6 last:pb-0">
      {/* The line joining one stage to the next */}
      {!isLast && (
        <span className="absolute bottom-0 left-4 top-8 w-px bg-frost" aria-hidden="true">
          {/* Fills in once the server reports this stage finished */}
          {finished && <span className="fill-down block h-full w-px bg-indigo-ink" />}
        </span>
      )}
      <Marker stage={stage} />

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
          <h3 className={`min-w-0 flex-1 text-body-lg ${waiting ? "text-steel" : ""}`}>
            {stage.label}
          </h3>
          {finished && <span className="text-caption text-steel">{stage.durationMs} ms</span>}
          {isDecision && DECISIONS[stage.status] ? (
            <StatusBadge status={DECISIONS[stage.status]} />
          ) : (
            <StageBadge status={stage.status} />
          )}
        </div>

        {sorted.length > 0 && (
          <div className="appear">
            <div className="mt-1 flex flex-wrap items-center gap-x-3">
              <span className="text-caption text-steel">{summarise(stage.checks)}</span>
              {hidden > 0 && (
                <button
                  type="button"
                  className="link-action"
                  aria-expanded={showAll}
                  onClick={() => setShowAll(!showAll)}
                >
                  {showAll ? "Show less" : flagged.length ? `Show all ${sorted.length}` : "Show details"}
                </button>
              )}
            </div>
            {visible.length > 0 && (
              <ul className="mt-3">
                {visible.map((check, index) => (
                  <CheckRow key={`${check.ruleId}-${index}`} check={check} />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
