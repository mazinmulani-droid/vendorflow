// GET /api/documents/:id/url — a link to view one document that expires after
// 60 seconds. The storage bucket itself is private.
import { isSubmissionId } from "@/lib/api/ids";
import { errorJson, json, notConfigured, serverError } from "@/lib/api/responses";
import { DOCUMENT_LINK_SECONDS } from "@/lib/constants";
import { getRepository } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const unavailable = notConfigured();
  if (unavailable) return unavailable;

  const { id } = await params;
  if (!isSubmissionId(id)) return errorJson("Document not found.", 404);

  try {
    const repository = getRepository();
    const document = await repository.getDocument(id);
    if (!document) return errorJson("Document not found.", 404);

    // A file that is not really a PDF or image is downloaded, never displayed.
    const downloadName = document.detected_type === "unknown" ? document.original_filename : undefined;
    const url = await repository.createSignedUrl(document.storage_path, DOCUMENT_LINK_SECONDS, downloadName);

    return json({ url, expiresInSeconds: DOCUMENT_LINK_SECONDS });
  } catch (error) {
    return serverError("Could not open the document", error);
  }
}
