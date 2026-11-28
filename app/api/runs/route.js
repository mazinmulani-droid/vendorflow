// GET /api/runs — the most recent verification runs, for the dashboard.
import { json, notConfigured, serverError } from "@/lib/api/responses";
import { getRepository } from "@/lib/db/repository";
import { toRecentRun } from "@/lib/db/submission-mapper";

export const dynamic = "force-dynamic";

export async function GET() {
  const unavailable = notConfigured();
  if (unavailable) return unavailable;

  try {
    const runs = await getRepository().listRecentRuns();
    return json({ runs: runs.map(toRecentRun) });
  } catch (error) {
    return serverError("Could not load recent runs", error);
  }
}
