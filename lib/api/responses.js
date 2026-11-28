// Shared helpers for API routes: consistent JSON replies that never expose
// internal error details or settings.
import { findMissingEnvVars } from "../env.js";

export function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export const errorJson = (message, status) => json({ error: message }, status);

// Returns a reply to send if the server settings are incomplete, otherwise null.
export function notConfigured() {
  if (findMissingEnvVars(process.env).length === 0) return null;
  return errorJson("The server is not configured yet.", 503);
}

// The details go to the server log; the browser gets a plain message.
export function serverError(context, error) {
  console.error(`${context}:`, error.message);
  return errorJson(`${context}. Please try again.`, 500);
}
