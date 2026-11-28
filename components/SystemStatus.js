"use client";
// Asks our own API (/api/health) whether the backend and database are ready,
// and shows exactly what it answers.
import { useEffect, useState } from "react";

const DATABASE_TEXT = {
  ready: "Ready — tables and private document bucket found",
  not_configured: "Not configured — Supabase settings are missing",
  not_ready: "Not ready — settings found, but the database check failed",
};

function StatusRow({ label, value }) {
  return (
    <div className="grid gap-1 border-b border-frost py-4 sm:grid-cols-[240px_1fr]">
      <dt className="text-body-sm font-normal text-steel">{label}</dt>
      <dd className="text-body">{value}</dd>
    </div>
  );
}

export default function SystemStatus() {
  // health is null while loading; failed is true if the API did not answer.
  const [health, setHealth] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    async function loadHealth() {
      try {
        const response = await fetch("/api/health", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        setHealth(await response.json());
      } catch {
        setFailed(true);
      }
    }
    loadHealth();
  }, []);

  let apiText = "Checking…";
  let databaseText = "Checking…";

  if (failed) {
    apiText = "Not responding";
    databaseText = "Unknown — the API did not respond";
  } else if (health) {
    apiText = "Running";
    databaseText = DATABASE_TEXT[health.database] ?? "Unknown";
  }

  return (
    <dl className="max-w-3xl border-t border-frost" aria-live="polite">
      <StatusRow label="Application API" value={apiText} />
      <StatusRow label="Database" value={databaseText} />
      <StatusRow label="Verification workflow" value="Not built yet" />
    </dl>
  );
}
