// Synthetic demo submissions. Every name, number and address here is invented.
//
// Each time a scenario is built it gets fresh identifiers from a "serial"
// number. Without that, running the same demo twice would be rejected the
// second time as an already-onboarded vendor.
import { gstinCheckDigit } from "../validation/identifiers.js";

export function makeGstin(stateCode, pan) {
  const first14 = `${stateCode}${pan}1Z`;
  return first14 + gstinCheckDigit(first14);
}

// A document as the checks see it. Real files are added in a later phase.
const file = (docType, name, detectedType = "pdf") => ({
  docType,
  originalFilename: name,
  detectedType,
  sizeBytes: 24_000,
});

const standardDocuments = () => [
  file("pan_card", "pan_card.pdf"),
  file("gst_certificate", "gst_certificate.pdf"),
  file("cancelled_cheque", "cancelled_cheque.pdf"),
];

// A complete, consistent submission. Scenarios then change one thing.
function company({ number, serial, panStart, panEnd, ...details }) {
  const four = String(serial % 10000).padStart(4, "0");
  const two = String(number).padStart(2, "0");
  const pan = `${panStart}${four}${panEnd}`;
  const stateCode = details.stateCode ?? "27";
  const accountNumber = `50${two}00${four}`;
  const slug = details.legalName.split(" ")[0].toLowerCase();

  return {
    tradeName: "",
    entityType: "private_limited",
    email: `accounts.${four}@${slug}.example`,
    phone: `98${two}00${four}`,
    addressLine: "Plot 14, Industrial Estate",
    city: "Pune",
    pincode: "411001",
    pan,
    gstRegistered: true,
    gstin: makeGstin(stateCode, pan),
    bankAccountHolder: details.legalName,
    bankName: "HDFC Bank",
    ifsc: "HDFC0000123",
    accountNumber,
    confirmAccountNumber: accountNumber,
    documents: standardDocuments(),
    ...details,
    stateCode,
  };
}

// The already-approved vendor that the duplicate checks compare against.
// Its identifiers are fixed on purpose.
export function buildBaselineVendor() {
  return company({
    number: 1,
    serial: 2002,
    panStart: "ZZBCN",
    panEnd: "L",
    legalName: "Northwind Office Supplies Pvt Ltd",
    contactName: "Rohit Menon",
    bankName: "ICICI Bank",
    ifsc: "ICIC0000104",
  });
}

export const SCENARIOS = [
  {
    key: "happy_path",
    code: "HP",
    title: "Complete and consistent submission",
    expected: "approved",
    build: (serial) =>
      company({
        number: 2,
        serial,
        panStart: "ZZACA",
        panEnd: "K",
        legalName: "Aarav Precision Tools Pvt Ltd",
        contactName: "Neha Aarav",
        bankAccountHolder: "Aarav Precision Tools Private Limited",
      }),
  },
  {
    key: "incomplete_typo",
    code: "E1",
    title: "GSTIN typo and a missing cancelled cheque",
    expected: "pending",
    build: (serial) => {
      const base = company({
        number: 3,
        serial,
        panStart: "ZZDCB",
        panEnd: "M",
        legalName: "Bluepeak Packaging Pvt Ltd",
        contactName: "Imran Sheikh",
      });
      // Mistype one digit inside the GSTIN (position 8).
      const digit = (Number(base.gstin[7]) + 1) % 10;
      return {
        ...base,
        gstin: base.gstin.slice(0, 7) + digit + base.gstin.slice(8),
        documents: base.documents.filter((d) => d.docType !== "cancelled_cheque"),
      };
    },
  },
  {
    key: "gstin_other_taxpayer",
    code: "E2",
    title: "GSTIN belongs to a different taxpayer",
    expected: "rejected",
    build: (serial) => {
      const base = company({
        number: 4,
        serial,
        panStart: "ZZECC",
        panEnd: "P",
        legalName: "Cedarline Logistics Pvt Ltd",
        contactName: "Farah Dsouza",
      });
      const someoneElsesPan = `ZZFCC${base.pan.slice(5, 9)}Q`;
      return { ...base, gstin: makeGstin(base.stateCode, someoneElsesPan) };
    },
  },
  {
    key: "reused_bank_account",
    code: "E3",
    title: "Bank account already used by another vendor",
    expected: "rejected",
    needsBaseline: true,
    build: (serial) => {
      const { bankName, ifsc, accountNumber } = buildBaselineVendor();
      return {
        ...company({
          number: 5,
          serial,
          panStart: "ZZGCO",
          panEnd: "R",
          legalName: "Orbit Facility Services Pvt Ltd",
          contactName: "Sanjay Rao",
        }),
        bankName,
        ifsc,
        accountNumber,
        confirmAccountNumber: accountNumber,
      };
    },
  },
  {
    key: "name_mismatch_company",
    code: "E4a",
    title: "Company paid into a differently named account",
    expected: "pending",
    build: (serial) =>
      company({
        number: 6,
        serial,
        panStart: "ZZHCZ",
        panEnd: "S",
        legalName: "Zenith Components Pvt Ltd",
        contactName: "Priya Nair",
        bankAccountHolder: "Zenith Trading Co",
      }),
  },
  {
    key: "sole_proprietor_account",
    code: "E4b",
    title: "Sole proprietor using a personal account",
    expected: "approved",
    build: (serial) =>
      company({
        number: 7,
        serial,
        panStart: "ZZJPK",
        panEnd: "T",
        legalName: "Meera Textiles",
        contactName: "Meera Kulkarni",
        entityType: "sole_proprietorship",
        bankAccountHolder: "Meera Kulkarni",
      }),
  },
  {
    key: "disguised_document",
    code: "E5",
    title: "Text file renamed to look like a PDF",
    expected: "pending",
    build: (serial) => {
      const base = company({
        number: 8,
        serial,
        panStart: "ZZKCD",
        panEnd: "U",
        legalName: "Delta Print Works Pvt Ltd",
        contactName: "Kabir Anand",
      });
      return {
        ...base,
        documents: base.documents.map((d) =>
          d.docType === "cancelled_cheque" ? { ...d, detectedType: "unknown" } : d
        ),
      };
    },
  },
  {
    key: "already_onboarded",
    code: "E6",
    title: "Approved vendor applies again",
    expected: "rejected",
    needsBaseline: true,
    build: () => buildBaselineVendor(),
  },
];

export const randomSerial = () => Math.floor(Math.random() * 10000);

export function buildScenario(key, serial = randomSerial()) {
  const scenario = SCENARIOS.find((item) => item.key === key);
  if (!scenario) throw new Error(`Unknown scenario "${key}".`);
  return scenario.build(serial);
}
