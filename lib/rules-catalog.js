// The decision rules in plain language, for the rules page. The full technical
// version is docs/DECISION_RULES.md; a test keeps the two lists in step.
// effect: the result when the rule is not satisfied.
export const RULE_CATALOG = [
  {
    stage: "intake",
    rules: [
      ["R-REQ-01", "All required details are filled in.", ["FIX"]],
      ["R-REQ-02", "A GST registered vendor gives a GSTIN.", ["FIX"]],
      ["R-REQ-03", "The account number and its confirmation match.", ["FIX"]],
      ["R-REQ-04", "A vendor who says they are not GST registered has not entered a GSTIN.", ["FIX"]],
    ],
  },
  {
    stage: "formats",
    rules: [
      ["R-FMT-01", "The PAN is 5 letters, 4 digits and 1 letter.", ["FIX"]],
      ["R-FMT-02", "The 4th letter of the PAN is a real holder type.", ["FIX"]],
      ["R-FMT-03", "The GSTIN has the 15-character GSTIN shape.", ["FIX"]],
      ["R-FMT-04", "The GSTIN starts with a real state code.", ["FIX"]],
      ["R-FMT-05", "The GSTIN's check digit is correct, which catches typing mistakes.", ["FIX"]],
      ["R-FMT-06", "The IFSC code is correctly formed.", ["FIX"]],
      ["R-FMT-07", "The account number is 9 to 18 digits.", ["FIX"]],
      ["R-FMT-08", "Email, mobile number and pincode are correctly formed.", ["FIX"]],
    ],
  },
  {
    stage: "consistency",
    rules: [
      ["R-XF-01", "The PAN inside the GSTIN is the PAN submitted. If not, the GSTIN belongs to someone else.", ["BLOCK"]],
      ["R-XF-02", "The PAN type fits the kind of business (for example, a company PAN for a company).", ["FIX"]],
      ["R-XF-03", "The 5th letter of the PAN matches the business name or proprietor's surname.", ["REVIEW"]],
      ["R-XF-04", "The GSTIN's state is the state in the address.", ["FIX"]],
      ["R-XF-05", "The IFSC code belongs to the named bank (for the banks in our local list).", ["FIX"]],
      ["R-XF-06", "The pincode lies in the stated state's postal region.", ["REVIEW"]],
    ],
  },
  {
    stage: "name_match",
    rules: [
      ["R-NM-01", "The account holder's name is the vendor's legal name, allowing for 'Pvt Ltd' and similar.", []],
      ["R-NM-02", "A close but not exact name is confirmed by a person.", ["REVIEW"]],
      ["R-NM-03", "A sole proprietor may use an account in their own name.", ["INFO"]],
      ["R-NM-04", "Otherwise a different name needs a bank letter and a procurement check.", ["FIX", "REVIEW"]],
    ],
  },
  {
    stage: "duplicates",
    rules: [
      ["R-DUP-01", "The PAN does not belong to a vendor already approved.", ["BLOCK"]],
      ["R-DUP-02", "The bank account is not used by a vendor with a different PAN.", ["BLOCK"]],
      ["R-DUP-03", "Email and phone are not shared with a different vendor.", ["REVIEW"]],
      ["R-DUP-04", "Earlier unresolved submissions with this PAN are recorded.", ["INFO"]],
    ],
  },
  {
    stage: "documents",
    rules: [
      ["R-DOC-01", "PAN card and cancelled cheque are uploaded, plus the GST certificate if registered.", ["FIX"]],
      ["R-DOC-02", "Each file really is the PDF or image its name says it is.", ["FIX"]],
      ["R-DOC-03", "Each file is not empty and no larger than 2 MB.", ["FIX"]],
      ["R-DOC-04", "Document contents are not read; this is always noted.", ["INFO"]],
    ],
  },
  {
    stage: "external",
    rules: [
      ["R-EXT-01", "PAN verification with the tax authority: not performed.", ["SKIPPED"]],
      ["R-EXT-02", "GSTIN status check with the GST network: not performed.", ["SKIPPED"]],
      ["R-EXT-03", "Bank account verification with the bank: not performed.", ["SKIPPED"]],
    ],
  },
];
