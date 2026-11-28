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

export const countByFilter = (items) =>
  Object.fromEntries(
    FILTERS.map(([filter]) => [filter, items.filter((item) => matchesStatus(item, filter)).length])
  );
