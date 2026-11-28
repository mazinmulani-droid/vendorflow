// What the command menu (Cmd/Ctrl + K) offers, and how typing narrows it.
import { SCENARIOS } from "../samples/scenarios.js";

const PAGES = [
  { id: "page-home", group: "Go to", label: "Dashboard", href: "/" },
  { id: "page-submit", group: "Go to", label: "New vendor", href: "/submit" },
  { id: "page-rules", group: "Go to", label: "Decision rules", href: "/rules" },
];

const DEMOS = SCENARIOS.map(({ key, code, title }) => ({
  id: `demo-${key}`,
  group: "Load a demo",
  label: `${code}: ${title}`,
  href: `/submit?scenario=${key}`,
}));

export function buildCommands(submissions = []) {
  const records = submissions.map((item) => ({
    id: item.id,
    group: "Submissions",
    label: item.legalName || "Unnamed vendor",
    detail: item.referenceCode,
    status: item.status,
    href: `/submissions/${item.id}`,
  }));
  return [...PAGES, ...DEMOS, ...records];
}

const GROUPS = ["Go to", "Load a demo", "Submissions"];

// Every typed word must appear somewhere in the command. Each group is capped so
// that one long list cannot push the others out of sight.
export function filterCommands(commands, query, perGroup = 5) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = commands.filter((command) => {
    const text = `${command.group} ${command.label} ${command.detail ?? ""}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return GROUPS.flatMap((group) => {
    const inGroup = matches.filter((command) => command.group === group);
    // With nothing typed, show all pages and demos but only the newest records.
    const limit = words.length === 0 && group !== "Submissions" ? inGroup.length : perGroup;
    return inGroup.slice(0, limit);
  });
}

// Moves the highlight up or down, wrapping around at the ends.
export const moveSelection = (index, step, length) =>
  length === 0 ? 0 : (index + step + length) % length;
