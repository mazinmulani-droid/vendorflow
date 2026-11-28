// Click through the nine stages to see what each one asks. Arrow keys work too.
"use client";
import { useRef, useState } from "react";
import { SeverityBadge } from "@/components/Badge";
import { moveSelection } from "@/lib/client/commands";
import { PIPELINE_STAGES } from "@/lib/constants";
import { RULE_CATALOG } from "@/lib/rules-catalog";

export default function PipelineExplorer() {
  const [selected, setSelected] = useState(0);
  const tabs = useRef([]);
  const stage = PIPELINE_STAGES[selected];
  const rules = RULE_CATALOG.find((group) => group.stage === stage.key)?.rules ?? [];

  function onKeyDown(event) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = moveSelection(selected, step, PIPELINE_STAGES.length);
    setSelected(next);
    tabs.current[next]?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Checking stages"
        className="grid grid-cols-3 gap-px rounded-sm border border-frost bg-frost lg:grid-cols-9"
      >
        {PIPELINE_STAGES.map((item, index) => {
          const active = index === selected;
          return (
            <button
              key={item.key}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`stage-tab-${item.key}`}
              aria-selected={active}
              aria-controls="stage-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={onKeyDown}
              className={`flex cursor-pointer flex-col items-start gap-2 border-t-2 p-3 text-left transition-colors ${
                active ? "border-indigo-ink bg-periwinkle-wash" : "border-pure-white bg-pure-white hover:bg-mist"
              }`}
            >
              <span className={`text-heading-sm ${active ? "text-indigo-ink" : "text-smoke"}`}>
                {index + 1}
              </span>
              <span className="text-caption">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div
        id="stage-panel"
        role="tabpanel"
        aria-labelledby={`stage-tab-${stage.key}`}
        key={stage.key}
        className="appear mt-6 grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]"
      >
        <div>
          <h3 className="text-heading-sm">{stage.label}</h3>
          <p className="mt-2 text-body">{stage.description}</p>
        </div>
        {rules.length > 0 ? (
          <ul>
            {rules.map(([id, text, effects]) => (
              <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-frost py-3">
                <span className="w-20 text-caption text-steel">{id}</span>
                <span className="min-w-0 flex-1 basis-56 text-body-sm">{text}</span>
                {effects.map((effect) => (
                  <SeverityBadge key={effect} severity={effect} />
                ))}
              </li>
            ))}
          </ul>
        ) : (
          <p className="callout self-start">
            This stage uses the results of the earlier ones. It adds no rules of its own.
          </p>
        )}
      </div>
    </div>
  );
}
