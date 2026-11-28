// The checking stages (1–7) in the order they run. Stages 8 (decision) and
// 9 (follow-up) use the results of these and live in decide.js and follow-up.js.
import { runBankName } from "./bank-name.js";
import { runConsistency } from "./consistency.js";
import { runDocuments } from "./documents.js";
import { runDuplicates } from "./duplicates.js";
import { runExternal } from "./external.js";
import { runFormats } from "./formats.js";
import { runIntake } from "./intake.js";

// Each run(submission, context) returns a list of checks (it may be async).
// "key" matches an entry in PIPELINE_STAGES in lib/constants.js.
export const CHECK_STAGES = [
  { key: "intake", run: runIntake },
  { key: "formats", run: runFormats },
  { key: "consistency", run: runConsistency },
  { key: "name_match", run: runBankName },
  { key: "duplicates", run: runDuplicates },
  { key: "documents", run: runDocuments },
  { key: "external", run: runExternal },
];
