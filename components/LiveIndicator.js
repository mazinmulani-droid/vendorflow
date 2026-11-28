// Says how fresh the dashboard is. The age counts up in real time.
"use client";
import { useEffect, useState } from "react";

export default function LiveIndicator({ updatedAt, offline }) {
  const [now, setNow] = useState(updatedAt);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.round((now - updatedAt) / 1000));

  return (
    <p className="flex items-center gap-2 text-caption text-steel">
      <span
        className={`h-2 w-2 rounded-sm ${offline ? "bg-smoke" : "live-dot bg-indigo-ink"}`}
        aria-hidden="true"
      />
      {offline ? "Not updating" : "Live"} · updated {seconds < 2 ? "just now" : `${seconds} s ago`}
    </p>
  );
}
