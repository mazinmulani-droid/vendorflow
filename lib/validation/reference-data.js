// Small local lookup tables used by the checks.
// They are intentionally partial where noted: a check that cannot find an entry
// says "not checked" rather than guessing.

// GST state code → state name and the first digit(s) its pincodes start with.
export const GST_STATES = {
  "01": { name: "Jammu and Kashmir", pinDigits: ["1"] },
  "02": { name: "Himachal Pradesh", pinDigits: ["1"] },
  "03": { name: "Punjab", pinDigits: ["1"] },
  "04": { name: "Chandigarh", pinDigits: ["1"] },
  "05": { name: "Uttarakhand", pinDigits: ["2"] },
  "06": { name: "Haryana", pinDigits: ["1"] },
  "07": { name: "Delhi", pinDigits: ["1"] },
  "08": { name: "Rajasthan", pinDigits: ["3"] },
  "09": { name: "Uttar Pradesh", pinDigits: ["2"] },
  "10": { name: "Bihar", pinDigits: ["8"] },
  "11": { name: "Sikkim", pinDigits: ["7"] },
  "12": { name: "Arunachal Pradesh", pinDigits: ["7"] },
  "13": { name: "Nagaland", pinDigits: ["7"] },
  "14": { name: "Manipur", pinDigits: ["7"] },
  "15": { name: "Mizoram", pinDigits: ["7"] },
  "16": { name: "Tripura", pinDigits: ["7"] },
  "17": { name: "Meghalaya", pinDigits: ["7"] },
  "18": { name: "Assam", pinDigits: ["7"] },
  "19": { name: "West Bengal", pinDigits: ["7"] },
  "20": { name: "Jharkhand", pinDigits: ["8"] },
  "21": { name: "Odisha", pinDigits: ["7"] },
  "22": { name: "Chhattisgarh", pinDigits: ["4"] },
  "23": { name: "Madhya Pradesh", pinDigits: ["4"] },
  "24": { name: "Gujarat", pinDigits: ["3"] },
  "26": { name: "Dadra and Nagar Haveli and Daman and Diu", pinDigits: ["3"] },
  "27": { name: "Maharashtra", pinDigits: ["4"] },
  "29": { name: "Karnataka", pinDigits: ["5"] },
  "30": { name: "Goa", pinDigits: ["4"] },
  "31": { name: "Lakshadweep", pinDigits: ["6"] },
  "32": { name: "Kerala", pinDigits: ["6"] },
  "33": { name: "Tamil Nadu", pinDigits: ["6"] },
  "34": { name: "Puducherry", pinDigits: ["5", "6"] },
  "35": { name: "Andaman and Nicobar Islands", pinDigits: ["7"] },
  "36": { name: "Telangana", pinDigits: ["5"] },
  "37": { name: "Andhra Pradesh", pinDigits: ["5"] },
  "38": { name: "Ladakh", pinDigits: ["1"] },
  "97": { name: "Other Territory", pinDigits: [] },
};

// The 4th character of a PAN says what kind of holder it belongs to.
export const PAN_HOLDER_TYPES = {
  P: "Individual",
  C: "Company",
  H: "Hindu Undivided Family",
  F: "Firm or LLP",
  A: "Association of Persons",
  T: "Trust",
  B: "Body of Individuals",
  L: "Local Authority",
  J: "Artificial Juridical Person",
  G: "Government",
};

// Entity types offered on the form, with the PAN holder type each should have.
export const ENTITY_TYPES = {
  private_limited: { label: "Private limited company", panType: "C" },
  public_limited: { label: "Public limited company", panType: "C" },
  llp: { label: "Limited liability partnership", panType: "F" },
  partnership: { label: "Partnership firm", panType: "F" },
  sole_proprietorship: { label: "Sole proprietorship", panType: "P" },
  huf: { label: "Hindu Undivided Family", panType: "H" },
  trust: { label: "Trust", panType: "T" },
};

// IFSC bank code (first 4 characters) → bank. A sample, not the full RBI list.
// "aliases" are the ways a vendor might type the bank's name.
export const BANKS = {
  SBIN: { name: "State Bank of India", aliases: ["state bank of india", "sbi"] },
  HDFC: { name: "HDFC Bank", aliases: ["hdfc"] },
  ICIC: { name: "ICICI Bank", aliases: ["icici"] },
  UTIB: { name: "Axis Bank", aliases: ["axis"] },
  KKBK: { name: "Kotak Mahindra Bank", aliases: ["kotak"] },
  PUNB: { name: "Punjab National Bank", aliases: ["punjab national", "pnb"] },
  BARB: { name: "Bank of Baroda", aliases: ["bank of baroda", "bob"] },
  CNRB: { name: "Canara Bank", aliases: ["canara"] },
  UBIN: { name: "Union Bank of India", aliases: ["union bank"] },
  IDIB: { name: "Indian Bank", aliases: ["indian bank"] },
  YESB: { name: "Yes Bank", aliases: ["yes bank"] },
  INDB: { name: "IndusInd Bank", aliases: ["indusind"] },
};

// Document types accepted with a submission.
export const DOCUMENT_TYPES = {
  pan_card: "PAN card",
  cancelled_cheque: "Cancelled cheque or bank letter",
  gst_certificate: "GST registration certificate",
  msme_certificate: "MSME certificate",
};
