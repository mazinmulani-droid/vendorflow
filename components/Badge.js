// Pill-shaped labels for outcomes, stages and check results. design.md allows no
// green or red, so each state differs by wording, icon and indigo/navy shading.
import Icon from "@/components/Icon";

const STYLES = {
  strong: "bg-midnight-ink text-pure-white border-midnight-ink", // needs attention now
  tint: "bg-periwinkle-wash text-midnight-ink border-periwinkle-wash", // good
  outline: "bg-pure-white text-midnight-ink border-amethyst-edge", // waiting
  quiet: "bg-mist text-steel border-frost", // neutral
  dashed: "bg-pure-white text-steel border-smoke border-dashed", // not checked
};

export function Badge({ tone, icon, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-tags border px-3 py-1 text-caption font-normal ${STYLES[tone]}`}
    >
      {icon && <Icon name={icon} />}
      {children}
    </span>
  );
}

const SUBMISSION = {
  approved: ["tint", "check", "Approved"],
  pending: ["outline", "clock", "Pending"],
  rejected: ["strong", "cross", "Rejected"],
  processing: ["quiet", "spinner", "Processing"],
  submitted: ["dashed", "circle", "Not verified"],
  error: ["dashed", "alert", "Run failed"],
};

const STAGE = {
  passed: ["tint", "check", "Passed"],
  warning: ["outline", "alert", "Review"],
  failed: ["strong", "cross", "Failed"],
  skipped: ["dashed", "dash", "Skipped"],
  error: ["strong", "alert", "Error"],
  running: ["outline", "spinner", "Running"],
  waiting: ["quiet", "circle", "Waiting"],
  not_run: ["dashed", "dash", "Not run"],
};

const SEVERITY = {
  BLOCK: ["strong", "cross", "Blocking"],
  FIX: ["outline", "alert", "Vendor to fix"],
  REVIEW: ["outline", "clock", "Review"],
  INFO: ["quiet", "info", "Note"],
  PASS: ["tint", "check", "Pass"],
  SKIPPED: ["dashed", "dash", "Not checked"],
};

function fromTable(table, value) {
  const [tone, icon, text] = table[value] ?? ["quiet", "info", value];
  return (
    <Badge tone={tone} icon={icon}>
      {text}
    </Badge>
  );
}

export const StatusBadge = ({ status }) => fromTable(SUBMISSION, status);
export const StageBadge = ({ status }) => fromTable(STAGE, status);
export const SeverityBadge = ({ severity }) => fromTable(SEVERITY, severity);
