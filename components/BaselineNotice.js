// Scenarios E3 and E6 only behave as described if the baseline vendor is already
// approved. This warns when it is not.
"use client";
import { useEffect, useState } from "react";
import { buildBaselineVendor } from "@/lib/samples/scenarios";

export default function BaselineNotice() {
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    async function look() {
      try {
        const response = await fetch("/api/submissions", { cache: "no-store" });
        const { submissions } = await response.json();
        const name = buildBaselineVendor().legalName;
        setMissing(!submissions.some((s) => s.legalName === name && s.status === "approved"));
      } catch {
        setMissing(false); // cannot tell, so say nothing
      }
    }
    look();
  }, []);

  if (!missing) return null;

  return (
    <p className="mt-4 max-w-3xl rounded-sm border border-midnight-ink p-4 text-body-sm" role="alert">
      The baseline vendor Northwind is not approved yet, so this scenario will not show its expected
      result. First load E6, submit it once (it will be approved), then come back.
    </p>
  );
}
