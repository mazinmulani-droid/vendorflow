// Creates the Supabase client used by the server (API routes and scripts).
// It uses the service-role key, which has full database access, so this file
// must never be imported by a component that runs in the browser.
import { createClient } from "@supabase/supabase-js";

export function createServerSupabase(env = process.env) {
  if (typeof window !== "undefined") {
    throw new Error("createServerSupabase must only run on the server.");
  }

  return createClient(
    env.SUPABASE_URL.trim(),
    env.SUPABASE_SERVICE_ROLE_KEY.trim(),
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
