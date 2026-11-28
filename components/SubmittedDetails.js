// What the vendor submitted. The bank account arrives from the server already masked.
import { ENTITY_TYPES, GST_STATES } from "@/lib/validation/reference-data";

function Group({ title, rows }) {
  return (
    <div className="min-w-0">
      <h3 className="text-body font-normal">{title}</h3>
      <dl className="mt-2">
        {rows.map(([label, value]) => (
          <div key={label} className="border-t border-frost py-2">
            <dt className="text-caption text-steel">{label}</dt>
            <dd className="break-words text-body-sm">{value || "Not provided"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const gstAnswer = (value) => (value === true ? "Yes" : value === false ? "No" : "");

export default function SubmittedDetails({ submission: s }) {
  return (
    <div className="grid gap-8 md:grid-cols-3">
      <Group
        title="Company"
        rows={[
          ["Legal name", s.legalName],
          ["Trade name", s.tradeName],
          ["Entity type", ENTITY_TYPES[s.entityType]?.label],
          ["Signatory or proprietor", s.contactName],
          ["Email", s.email],
          ["Phone", s.phone],
          ["Address", [s.addressLine, s.city, s.pincode].filter(Boolean).join(", ")],
          ["State", GST_STATES[s.stateCode]?.name],
        ]}
      />
      <Group
        title="Tax"
        rows={[
          ["PAN", s.pan],
          ["GST registered", gstAnswer(s.gstRegistered)],
          ["GSTIN", s.gstin],
        ]}
      />
      <Group
        title="Bank"
        rows={[
          ["Account holder", s.bankAccountHolder],
          ["Bank", s.bankName],
          ["IFSC", s.ifsc],
          ["Account number", s.accountNumberMasked],
        ]}
      />
    </div>
  );
}
