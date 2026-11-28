// The vendor submission form. It deliberately does not insist on complete or
// correct details: finding what is wrong is the job of the verification process.
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileField, SelectField, TextField } from "@/components/FormFields";
import ScenarioPicker from "@/components/ScenarioPicker";
import { checkSelectedFiles } from "@/lib/client/upload-limits";
import { sampleFile } from "@/lib/samples/files";
import { buildScenario } from "@/lib/samples/scenarios";
import { DOCUMENT_TYPES, ENTITY_TYPES, GST_STATES } from "@/lib/validation/reference-data";

const EMPTY = {
  legalName: "", tradeName: "", entityType: "", contactName: "", email: "", phone: "",
  addressLine: "", city: "", stateCode: "", pincode: "", pan: "", gstRegistered: "", gstin: "",
  bankAccountHolder: "", bankName: "", ifsc: "", accountNumber: "", confirmAccountNumber: "",
  scenarioKey: "",
};

const ENTITY_OPTIONS = Object.entries(ENTITY_TYPES).map(([key, { label }]) => [key, label]);
const STATE_OPTIONS = Object.entries(GST_STATES)
  .map(([code, { name }]) => [code, `${name} (${code})`])
  .sort((a, b) => a[1].localeCompare(b[1]));
const YES_NO = [["yes", "Yes"], ["no", "No"]];

const DOCUMENT_HINTS = {
  pan_card: "Required",
  cancelled_cheque: "Required",
  gst_certificate: "Required if GST registered",
  msme_certificate: "Optional",
};

function Section({ title, children }) {
  return (
    <fieldset className="border-t border-frost py-8">
      <legend className="sr-only">{title}</legend>
      <h2 className="text-heading-sm" aria-hidden="true">
        {title}
      </h2>
      <div className="mt-6 grid max-w-4xl gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

// Turns a demo scenario into form values and files.
function loadScenario(key) {
  const { documents, ...values } = buildScenario(key);
  return {
    values: {
      ...EMPTY,
      ...values,
      gstRegistered: values.gstRegistered ? "yes" : "no",
      scenarioKey: key,
    },
    files: Object.fromEntries(documents.map((d) => [d.docType, sampleFile(d, values)])),
  };
}

async function sendSubmission(values, files) {
  const formData = new FormData();
  for (const [name, value] of Object.entries(values)) formData.set(name, value);
  for (const [docType, file] of Object.entries(files)) {
    if (file) formData.set(docType, file);
  }

  const response = await fetch("/api/submissions", { method: "POST", body: formData });
  // The host can refuse very large requests with a reply that is not JSON.
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      body.error ??
        (response.status === 413
          ? "The upload is too large. Documents may total 4 MB."
          : `The submission could not be saved (${response.status}).`)
    );
  }
  return body;
}

export default function VendorForm() {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY);
  const [files, setFiles] = useState({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const setValue = (name, value) => setValues((current) => ({ ...current, [name]: value }));
  const setFile = (docType, file) => {
    setFiles((current) => ({ ...current, [docType]: file }));
    setError("");
  };

  function applyScenario(key) {
    const sample = loadScenario(key);
    setValues(sample.values);
    setFiles(sample.files);
    setError("");
  }

  function clearForm() {
    setValues(EMPTY);
    setFiles({});
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    const problem = checkSelectedFiles(files);
    if (problem) return setError(problem);

    setSending(true);
    setError("");
    try {
      const { id } = await sendSubmission(values, files);
      router.push(`/submissions/${id}?run=1`);
    } catch (failure) {
      setError(failure.message || "The submission could not be sent. Check your connection.");
      setSending(false);
    }
  }

  const field = (name) => ({ id: name, value: values[name], onChange: setValue });

  return (
    <>
      <div className="page-column pb-12">
        <ScenarioPicker selected={values.scenarioKey} onSelect={applyScenario} />
      </div>

      <form onSubmit={submit} className="page-column pb-16" noValidate>
        <Section title="Company">
          <TextField label="Legal name" {...field("legalName")} />
          <TextField label="Trade name (optional)" {...field("tradeName")} />
          <SelectField label="Entity type" options={ENTITY_OPTIONS} {...field("entityType")} />
          <TextField
            label="Authorised signatory or proprietor"
            {...field("contactName")}
          />
          <TextField label="Email" type="email" {...field("email")} />
          <TextField label="Phone" inputMode="tel" {...field("phone")} />
          <TextField label="Address" {...field("addressLine")} />
          <TextField label="City" {...field("city")} />
          <SelectField label="State" options={STATE_OPTIONS} {...field("stateCode")} />
          <TextField label="Pincode" inputMode="numeric" {...field("pincode")} />
        </Section>

        <Section title="Tax">
          <TextField label="PAN" hint="10 characters, as on the PAN card" {...field("pan")} />
          <SelectField label="GST registered?" options={YES_NO} {...field("gstRegistered")} />
          <TextField label="GSTIN" hint="15 characters, if GST registered" {...field("gstin")} />
        </Section>

        <Section title="Bank">
          <TextField label="Account holder name" {...field("bankAccountHolder")} />
          <TextField label="Bank name" {...field("bankName")} />
          <TextField label="IFSC code" {...field("ifsc")} />
          <TextField
            label="Account number"
            inputMode="numeric"
            hint="Stored encrypted; only the last 4 digits are shown again"
            {...field("accountNumber")}
          />
          <TextField
            label="Confirm account number"
            inputMode="numeric"
            {...field("confirmAccountNumber")}
          />
        </Section>

        <fieldset className="border-t border-frost py-8">
          <legend className="sr-only">Documents</legend>
          <h2 className="text-heading-sm" aria-hidden="true">
            Documents
          </h2>
          <p className="mt-2 text-body-sm">
            PDF, PNG or JPEG. Up to 2 MB each and 4 MB in total. To try uploading by hand, download a{" "}
            <a href="/samples/pan_card.pdf" download className="text-indigo-ink underline">
              sample PAN card
            </a>
            ,{" "}
            <a href="/samples/cancelled_cheque.pdf" download className="text-indigo-ink underline">
              cheque
            </a>
            ,{" "}
            <a href="/samples/gst_certificate.pdf" download className="text-indigo-ink underline">
              GST certificate
            </a>{" "}
            or a{" "}
            <a href="/samples/disguised_cheque.pdf" download className="text-indigo-ink underline">
              disguised file
            </a>
            .
          </p>
          <div className="mt-6 max-w-4xl">
            {Object.entries(DOCUMENT_TYPES).map(([docType, label]) => (
              <FileField
                key={docType}
                id={docType}
                label={label}
                hint={DOCUMENT_HINTS[docType]}
                file={files[docType]}
                onChange={setFile}
              />
            ))}
          </div>
        </fieldset>

        <div className="border-t border-frost pt-8">
          <p className="max-w-3xl bg-periwinkle-wash p-4 text-body-sm">
            Demonstration only: use made-up data. Anyone with the link to this app can view
            submissions. Nothing is verified with a government or bank service.
          </p>
          {error && (
            <p className="mt-4 rounded-sm border border-midnight-ink p-4 text-body-sm" role="alert">
              {error}
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={sending}
              className="btn-primary cursor-pointer disabled:cursor-wait disabled:opacity-60"
            >
              {sending ? "Saving…" : "Submit and verify"}
            </button>
            <button type="button" className="btn-ghost cursor-pointer" onClick={clearForm}>
              Clear form
            </button>
            <Link href="/" className="btn-ghost">
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </>
  );
}
