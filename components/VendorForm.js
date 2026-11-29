// The vendor submission form. It deliberately does not insist on complete or
// correct details: finding what is wrong is the job of the verification process.
"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FileField, SelectField, TextField } from "@/components/FormFields";
import NameMatchMeter from "@/components/NameMatchMeter";
import ScenarioPicker from "@/components/ScenarioPicker";
import { fieldHint, nameMatchPreview } from "@/lib/client/live-checks";
import { buildScenario, SCENARIOS } from "@/lib/samples/scenarios";
import { checkSelectedFiles } from "@/lib/client/upload-limits";
import { sampleFile } from "@/lib/samples/files";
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

const SAMPLE_LINKS = [
  ["pan_card.pdf", "PAN card"],
  ["cancelled_cheque.pdf", "Cheque"],
  ["gst_certificate.pdf", "GST certificate"],
  ["disguised_cheque.pdf", "Disguised file"],
];

// One part of the form: its title on the left, its fields on the right.
function Section({ title, description, children }) {
  return (
    <fieldset className="border-t border-frost">
      <legend className="sr-only">{title}</legend>
      <div className="page-column grid gap-6 py-10 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div>
          <h2 className="text-heading-sm" aria-hidden="true">
            {title}
          </h2>
          <p className="mt-2 max-w-xs text-body-sm text-steel">{description}</p>
        </div>
        <div className="max-w-3xl">{children}</div>
      </div>
    </fieldset>
  );
}

const Grid = ({ children }) => <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>;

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

// initialScenario: a demo named in the page address (from the command menu).
export default function VendorForm({ initialScenario, requestedAt }) {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY);
  const [files, setFiles] = useState({});
  const [sending, setSending] = useState(false);
  const [savedAs, setSavedAs] = useState(""); // reference code once the server has saved it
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

  useEffect(() => {
    if (!SCENARIOS.some((scenario) => scenario.key === initialScenario)) return;
    async function load() {
      await Promise.resolve(); // apply after the page has appeared
      const sample = loadScenario(initialScenario);
      setValues(sample.values);
      setFiles(sample.files);
      setError("");
    }
    load();
  }, [initialScenario, requestedAt]);

  async function submit(event) {
    event.preventDefault();
    const problem = checkSelectedFiles(files);
    if (problem) return setError(problem);

    setSending(true);
    setError("");
    try {
      const { id, referenceCode } = await sendSubmission(values, files);
      // Say so at once: on a slow connection the next page can take a while.
      setSavedAs(referenceCode);
      router.push(`/submissions/${id}?run=1`);
    } catch (failure) {
      setError(failure.message || "The submission could not be sent. Check your connection.");
      setSending(false);
    }
  }

  const field = (name) => ({ id: name, value: values[name], onChange: setValue });
  const checked = (name) => ({ ...field(name), live: fieldHint(name, values) });
  const loaded = SCENARIOS.find((scenario) => scenario.key === values.scenarioKey);

  // The samples sit inside the form so the bottom bar is in view while choosing one.
  return (
    <form onSubmit={submit} noValidate>
      <div className="page-column py-10">
        <ScenarioPicker selected={values.scenarioKey} onSelect={applyScenario} />
      </div>

      <Section title="Company" description="Who the vendor is and how to reach them.">
        <Grid>
          <TextField label="Legal name" wide {...field("legalName")} />
          <TextField label="Trade name (optional)" {...field("tradeName")} />
          <SelectField label="Entity type" options={ENTITY_OPTIONS} {...field("entityType")} />
          <TextField label="Authorised signatory or proprietor" wide {...field("contactName")} />
          <TextField label="Email" type="email" {...field("email")} />
          <TextField label="Phone" inputMode="tel" {...field("phone")} />
          <TextField label="Address" wide {...field("addressLine")} />
          <TextField label="City" {...field("city")} />
          <SelectField label="State" options={STATE_OPTIONS} {...field("stateCode")} />
          <TextField label="Pincode" inputMode="numeric" {...field("pincode")} />
        </Grid>
      </Section>

      <Section title="Tax" description="PAN and GST registration. Hints appear as you type; the server decides.">
        <Grid>
          <TextField label="PAN" hint="10 characters, as on the PAN card" {...checked("pan")} />
          <SelectField label="GST registered?" options={YES_NO} {...field("gstRegistered")} />
          <TextField label="GSTIN" hint="15 characters, if GST registered" wide {...checked("gstin")} />
        </Grid>
      </Section>

      <Section title="Bank" description="The account payments would be made to.">
        <Grid>
          <TextField label="Account holder name" wide {...field("bankAccountHolder")} />
          <TextField label="Bank name" {...field("bankName")} />
          <TextField label="IFSC code" {...checked("ifsc")} />
          <TextField
            label="Account number"
            inputMode="numeric"
            hint="Stored encrypted; only the last 4 digits are shown again"
            {...field("accountNumber")}
          />
          <TextField
            label="Confirm account number"
            inputMode="numeric"
            {...checked("confirmAccountNumber")}
          />
          <NameMatchMeter preview={nameMatchPreview(values)} />
        </Grid>
      </Section>

      <Section title="Documents" description="PDF, PNG or JPEG. Up to 2 MB each and 4 MB in total.">
        <div className="border-t border-frost">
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
        <p className="mt-4 text-body-sm">
          To try uploading by hand, download:{" "}
          {SAMPLE_LINKS.map(([file, text]) => (
            <a key={file} href={`/samples/${file}`} download className="link mr-3 inline-block">
              {text}
            </a>
          ))}
        </p>
        <p className="callout mt-6">
          Demonstration only: use made-up data. Anyone with the link to this app can view
          submissions. Nothing is verified with a government or bank service.
        </p>
      </Section>

      {/* Stays at the bottom of the window, so submitting never needs scrolling. */}
      <div className="sticky bottom-0 z-30 border-t border-frost bg-pure-white">
        <div className="page-column py-3">
          {error && (
            <p className="callout-alert mb-3" role="alert">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 text-body-sm" role="status">
              {savedAs ? (
                <>
                  <span className="tag mr-2">Saved</span>
                  {savedAs} is saved. Opening the verification run…
                </>
              ) : loaded ? (
                <>
                  <span className="tag mr-2">{loaded.code}</span>
                  {loaded.title}
                </>
              ) : (
                "Manual entry"
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={sending} className="btn-primary btn-compact">
                {savedAs ? "Opening…" : sending ? "Saving…" : "Submit and verify"}
              </button>
              <button type="button" className="btn-ghost btn-compact" onClick={clearForm}>
                Clear form
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
