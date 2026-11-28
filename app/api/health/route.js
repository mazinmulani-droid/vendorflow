// GET /api/health — reports whether the backend and database are ready.
// It is public, so it returns only a status word: no keys, no error details.
import { RULES_VERSION } from "@/lib/constants";
import { DATABASE_ENV_VARS, findMissingEnvVars } from "@/lib/env";
import { checkDatabase } from "@/lib/setup/check-database";
import { createServerSupabase } from "@/lib/supabase/server";

// Always check at request time; never reuse an answer saved at build time.
export const dynamic = "force-dynamic";

async function getDatabaseState() {
  if (findMissingEnvVars(process.env, DATABASE_ENV_VARS).length > 0) {
    return "not_configured";
  }

  try {
    const result = await checkDatabase(createServerSupabase());
    return result.ok ? "ready" : "not_ready";
  } catch (error) {
    // Details go to the server log only.
    console.error("Health check failed:", error.message);
    return "not_ready";
  }
}

export async function GET() {
  return Response.json(
    {
      app: "ok",
      rulesVersion: RULES_VERSION,
      database: await getDatabaseState(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
