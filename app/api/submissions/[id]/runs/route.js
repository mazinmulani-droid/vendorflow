// POST /api/submissions/:id/runs — starts a verification run and streams its
// progress as NDJSON: one JSON object per line, sent as each stage finishes.
import { after } from "next/server";
import { isSubmissionId } from "@/lib/api/ids";
import { errorJson, notConfigured, serverError } from "@/lib/api/responses";
import { getRepository } from "@/lib/db/repository";
import { executeRun, startRun } from "@/lib/pipeline/run-pipeline";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // seconds allowed on Vercel

const STREAM_HEADERS = {
  // The body is NDJSON text, but it is labelled as plain bytes on purpose: Vercel
  // compresses text and JSON replies, and compressed lines were sometimes held
  // back for several seconds and then delivered all at once.
  "Content-Type": "application/octet-stream",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store, no-transform",
  "X-Accel-Buffering": "no",
};

// Turns executeRun's events into a response body that is written line by line.
function streamRun(context, repository) {
  const encoder = new TextEncoder();
  let controller;
  let closed = false;

  const body = new ReadableStream({
    start(c) {
      controller = c;
    },
    cancel() {
      closed = true; // the viewer left; the run carries on
    },
  });

  const emit = (event) => {
    if (!closed) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
  };

  const work = executeRun(context, { repository, emit }).finally(() => {
    if (!closed) controller.close();
    closed = true;
  });
  // Keeps the server function alive until the run is saved, even if the viewer leaves.
  after(() => work);

  return new Response(body, { headers: STREAM_HEADERS });
}

export async function POST(request, { params }) {
  const unavailable = notConfigured();
  if (unavailable) return unavailable;

  const { id } = await params;
  if (!isSubmissionId(id)) return errorJson("Submission not found.", 404);

  try {
    const repository = getRepository();
    const started = await startRun({ submissionId: id, repository });
    if (!started.ok) return errorJson(started.message, started.status);

    return streamRun(started.context, repository);
  } catch (error) {
    return serverError("Could not start the verification", error);
  }
}
