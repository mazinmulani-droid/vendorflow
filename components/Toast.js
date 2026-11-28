// A short notice in the corner when a run finishes. It leaves by itself.
"use client";
import { useEffect } from "react";
import { StatusBadge } from "@/components/Badge";

const SHOWN_MS = 7000;

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end" role="status">
      {toast && (
        <div className="toast pointer-events-auto flex max-w-md items-center gap-4 rounded-sm border border-indigo-ink bg-pure-white p-4">
          <StatusBadge status={toast.decision} />
          <p className="min-w-0 text-body-sm">
            {toast.text}
            <a href="#decision-title" className="link ml-2" onClick={onClose}>
              See why
            </a>
          </p>
          <button type="button" className="link-action" onClick={onClose}>
            Close
          </button>
        </div>
      )}
    </div>
  );
}
