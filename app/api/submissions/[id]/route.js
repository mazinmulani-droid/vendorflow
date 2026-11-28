// GET /api/submissions/:id — one submission with its documents and run history.
import { isSubmissionId } from "@/lib/api/ids";
import { errorJson, json, notConfigured, serverError } from "@/lib/api/responses";
import { getRepository } from "@/lib/db/repository";
import { toDetail, toDocumentView, toRunView } from "@/lib/db/submission-mapper";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const unavailable = notConfigured();
  if (unavailable) return unavailable;

  const { id } = await params;
  if (!isSubmissionId(id)) return errorJson("Submission not found.", 404);

  try {
    const repository = getRepository();
    const found = await repository.getSubmission(id);
    if (!found) return errorJson("Submission not found.", 404);
    const runs = await repository.listRuns(id);

    return json({
      submission: toDetail(found.submission),
      documents: found.documents.map(toDocumentView),
      runs: runs.map((run) => toRunView(run)),
    });
  } catch (error) {
    return serverError("Could not load the submission", error);
  }
}
