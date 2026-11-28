// The drafted message to the vendor (nothing is sent), and separate notes for
// procurement that the vendor must not see.
"use client";
import { useState } from "react";
import { SeverityBadge } from "@/components/Badge";

export default function FollowUpMessage({ followUp, internalNotes = [] }) {
  const [copied, setCopied] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${followUp.subject}\n\n${followUp.body}`);
      setCopied("Copied");
    } catch {
      setCopied("Copying is blocked here: select the text instead");
    }
  }

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <section aria-labelledby="follow-up-title" className="min-w-0">
        <p className="section-label">Draft — not sent</p>
        <h2 id="follow-up-title" className="mt-2 text-heading-sm">
          Message to the vendor
        </h2>
        <div className="mt-4 rounded-sm border border-frost">
          <p className="border-b border-frost bg-mist px-5 py-3 text-body-sm font-normal">
            Subject: {followUp.subject}
          </p>
          <p className="whitespace-pre-wrap break-words px-5 py-4 text-body-sm">{followUp.body}</p>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button type="button" className="btn-ghost" onClick={copy}>
            Copy message
          </button>
          <span className="text-body-sm text-steel" role="status">
            {copied}
          </span>
        </div>
      </section>

      <section aria-labelledby="notes-title" className="min-w-0">
        <p className="section-label">Not shared with the vendor</p>
        <h2 id="notes-title" className="mt-2 text-heading-sm">
          Notes for procurement
        </h2>
        {internalNotes.length === 0 ? (
          <p className="mt-4 text-body-sm">Nothing to note.</p>
        ) : (
          <ul className="mt-4">
            {internalNotes.map((item, index) => (
              <li key={`${item.ruleId}-${index}`} className="border-t border-frost py-3">
                <SeverityBadge severity={item.severity} />
                <p className="mt-2 break-words text-body-sm">
                  <span className="mr-2 text-caption text-steel">{item.ruleId}</span>
                  {item.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
