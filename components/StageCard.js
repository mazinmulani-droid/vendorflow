// One stage of a run: its status, measured time and check results. Stages that
// need attention open by themselves; the others can be opened on request.
"use client";
import { useState } from "react";
import { SeverityBadge, StageBadge, StatusBadge } from "@/components/Badge";

const NEEDS_ATTENTION = ["BLOCK", "FIX", "REVIEW"];

// The decision stage is labelled with the outcome rather than passed or failed.
const DECISIONS = { passed: "approved", warning: "pending", failed: "rejected" };

// Most important results first.
const ORDER = ["BLOCK", "FIX", "REVIEW", "INFO", "SKIPPED", "PASS"];
const byImportance = (a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity);

function CheckRow({ check }) {
  return (
    <li className="grid gap-2 border-t border-frost py-3 sm:grid-cols-[150px_1fr]">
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

export default function StageCard({ stage }) {
  const flagged = stage.checks.some((check) => NEEDS_ATTENTION.includes(check.severity));
  // null means "not chosen": follow the automatic behaviour.
  const [chosen, setChosen] = useState(null);
  const open = chosen ?? (flagged && stage.key !== "decision");
  const checks = [...stage.checks].sort(byImportance);
  const finished = stage.durationMs !== null;

  return (
    <li className={`border-b border-frost py-4 ${stage.status === "running" ? "bg-mist" : ""}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-2">
        <span className="w-6 text-body-sm text-steel">{stage.order}</span>
        <h3 className="min-w-0 flex-1 text-body-lg">{stage.label}</h3>
        {finished && <span className="text-caption text-steel">{stage.durationMs} ms</span>}
        {stage.key === "decision" && DECISIONS[stage.status] ? (
          <StatusBadge status={DECISIONS[stage.status]} />
        ) : (
          <StageBadge status={stage.status} />
        )}
      </div>

      {checks.length > 0 && (
        <div className="mt-2 px-2 sm:pl-12">
          <button
            type="button"
            className="cursor-pointer text-body-sm font-normal text-indigo-ink hover:text-indigo-hover"
            aria-expanded={open}
            onClick={() => setChosen(!open)}
          >
            {open ? "Hide details" : "Show details"}
          </button>
          <span className="ml-3 text-caption text-steel">{summarise(stage.checks)}</span>
          {open && (
            <ul className="mt-3">
              {checks.map((check, index) => (
                <CheckRow key={`${check.ruleId}-${index}`} check={check} />
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}
