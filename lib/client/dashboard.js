// Totals and filtering for the dashboard table.

// Statuses without a decision are grouped together.
export const UNDECIDED = ["submitted", "processing", "error"];

export const FILTERS = [
  ["all", "All"],
  ["approved", "Approved"],
  ["pending", "Pending"],
  ["rejected", "Rejected"],
  ["undecided", "No decision"],
];

const matchesStatus = (item, filter) => {
  if (filter === "all") return true;
  if (filter === "undecided") return UNDECIDED.includes(item.status);
  return item.status === filter;
};

// query matches the reference code or the legal name, ignoring capitals.
export function filterSubmissions(items, { status = "all", query = "" } = {}) {
  const wanted = query.trim().toLowerCase();
  return items.filter(
    (item) =>
      matchesStatus(item, status) &&
      (!wanted || `${item.referenceCode} ${item.legalName}`.toLowerCase().includes(wanted))
  );
}

// Ids present now that were not there at the previous refresh.
export function newIds(previous, current) {
  if (!previous) return [];
  const seen = new Set(previous.map((item) => item.id));
  return current.filter((item) => !seen.has(item.id)).map((item) => item.id);
}

// The parts of the outcome bar, in a fixed order with fixed colours.
const OUTCOME_PARTS = [
  ["approved", "Approved", "bg-indigo-ink"],
  ["pending", "Pending", "bg-amethyst-edge"],
  ["rejected", "Rejected", "bg-midnight-ink"],
  ["undecided", "No decision", "bg-smoke"],
];

export function outcomeShares(counts) {
  const total = counts.all || 0;
  return OUTCOME_PARTS.map(([key, label, className]) => {
    const count = counts[key] ?? 0;
    const share = total ? count / total : 0;
    return { key, label, className, count, share, percent: Math.round(share * 100) };
  });
}

export const countByFilter = (items) =>
  Object.fromEntries(
    FILTERS.map(([filter]) => [filter, items.filter((item) => matchesStatus(item, filter)).length])
  );

const CSV_COLUMNS = [
  ["Reference", "referenceCode"],
  ["Vendor", "legalName"],
  ["PAN", "pan"],
  ["GSTIN", "gstin"],
  ["Status", "status"],
  ["Next action", "nextAction"],
  ["Submitted", "createdAt"],
];

// Vendors type their own names, and a spreadsheet runs text that starts with
// = + - or @ as a formula. A leading apostrophe keeps it as plain text.
function csvCell(value) {
  const text = String(value ?? "");
  const safe = /^\s*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function toCsv(items) {
  const rows = items.map((item) => CSV_COLUMNS.map(([, key]) => item[key]));
  return [CSV_COLUMNS.map(([heading]) => heading), ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
}
