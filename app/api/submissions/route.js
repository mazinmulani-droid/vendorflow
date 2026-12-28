// GET  /api/submissions — list of submissions (identifiers masked) and totals.
// POST /api/submissions — save a new submission sent as multipart form data.
import { errorJson, json, notConfigured, serverError } from "@/lib/api/responses";
import { MAX_REQUEST_BYTES, MAX_SUBMISSIONS_PER_MINUTE } from "@/lib/constants";
import { getRepository } from "@/lib/db/repository";
import { toListItem } from "@/lib/db/submission-mapper";
import { createSubmission } from "@/lib/intake/create-submission";
import { readSubmissionForm, UploadError } from "@/lib/intake/read-form";

export const dynamic = "force-dynamic";

// Totals by status, for the dashboard.
function countByStatus(items) {
  const counts = { total: items.length };
  for (const item of items) counts[item.status] = (counts[item.status] ?? 0) + 1;
  return counts;
}

export async function GET() {
  const unavailable = notConfigured();
  if (unavailable) return unavailable;

  try {
    const submissions = (await getRepository().listSubmissions()).map(toListItem);
    return json({ submissions, stats: countByStatus(submissions) });
  } catch (error) {
    return serverError("Could not load submissions", error);
  }
}

export async function POST(request) {
  const unavailable = notConfigured();
  if (unavailable) return unavailable;

  if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) {
    return errorJson("The upload is too large. Documents may total 4 MB.", 413);
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return errorJson("Send the submission as form data.", 400);
  }

  try {
    const { fields, files } = readSubmissionForm(formData);
    const repository = getRepository();
    // shortcut: one limit shared by all visitors, move to a limit per user once there is a login.
    const recent = await repository.countSubmissionsSince(new Date(Date.now() - 60_000));
    if (recent >= MAX_SUBMISSIONS_PER_MINUTE) {
      return errorJson("Too many submissions right now. Please try again in a minute.", 429);
    }
    const created = await createSubmission({ fields, files, repository });
    return json(created, 201);
  } catch (error) {
    if (error instanceof UploadError) return errorJson(error.message, error.status);
    return serverError("Could not save the submission", error);
  }
}
