// The uploaded files, what each one really is, and a temporary link to view it.
"use client";
import { useState } from "react";
import { Badge } from "@/components/Badge";
import Icon from "@/components/Icon";
import { typeFromFilename } from "@/lib/validation/documents";
import { DOCUMENT_TYPES } from "@/lib/validation/reference-data";

const kilobytes = (bytes) => `${Math.max(1, Math.round(bytes / 1024))} KB`;

function DocumentRow({ document }) {
  const [link, setLink] = useState(null);
  const [message, setMessage] = useState("");
  const genuine = document.detectedType === typeFromFilename(document.originalFilename);
  const contents =
    document.detectedType === "unknown" ? "not a PDF or image" : document.detectedType.toUpperCase();

  async function getLink() {
    setMessage("Creating link…");
    setLink(null);
    try {
      const response = await fetch(`/api/documents/${document.id}/url`, { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setLink(body);
      setMessage("");
    } catch (error) {
      setMessage(error.message || "Could not create the link.");
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-frost py-4">
      <Icon name="file" className="text-indigo-ink" />
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-body-sm font-normal">{DOCUMENT_TYPES[document.docType]}</p>
        <p className="break-all text-caption text-steel">
          {document.originalFilename} · {kilobytes(document.sizeBytes)}
        </p>
      </div>
      <Badge tone={genuine ? "tint" : "strong"} icon={genuine ? "check" : "cross"}>
        Contents: {contents}
      </Badge>
      <button type="button" className="btn-small" onClick={getLink}>
        Get view link
      </button>
      {(link || message) && (
        <p className="w-full text-body-sm" role="status">
          {link ? (
            <>
              <a href={link.url} target="_blank" rel="noreferrer" className="link">
                {genuine ? "Open document" : "Download file"}
              </a>{" "}
              (the link works for {link.expiresInSeconds} seconds)
            </>
          ) : (
            message
          )}
        </p>
      )}
    </li>
  );
}

export default function DocumentList({ documents }) {
  if (documents.length === 0) return <p className="text-body-sm">No documents were uploaded.</p>;

  return (
    <ul>
      {documents.map((document) => (
        <DocumentRow key={document.id} document={document} />
      ))}
    </ul>
  );
}
