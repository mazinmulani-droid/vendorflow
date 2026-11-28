// GET /api/submissions/:id — one submission with its documents.
// (Verification runs are added to this reply in Phase 3.)
import { errorJson, json, notConfigured, serverError } from "@/lib/api/responses";
import { getRepository } from "@/lib/db/repository";
import { toDetail, toDocumentView } from "@/lib/db/submission-mapper";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request, { params }) {
  const unavailable = notConfigured();
  if (unavailable) return unavailable;

  const { id } = await params;
  if (!UUID.test(id)) return errorJson("Submission not found.", 404);

  try {
    const found = await getRepository().getSubmission(id);
    if (!found) return errorJson("Submission not found.", 404);

    return json({
      submission: toDetail(found.submission),
      documents: found.documents.map(toDocumentView),
    });
  } catch (error) {
    return serverError("Could not load the submission", error);
  }
}
