// Runs verification for a saved submission and prints each stage as it arrives.
//   npm run verify -- VF-00001
//   npm run verify -- VF-00001 https://your-app.vercel.app
// The time at the start of each line shows when that line reached this computer.

const [reference, baseUrl = "http://localhost:3000"] = process.argv.slice(2);
if (!reference) {
  console.error("Usage: npm run verify -- VF-00001 [address]");
  process.exit(1);
}

const list = await (await fetch(`${baseUrl}/api/submissions`)).json();
const submission = list.submissions?.find((item) => item.referenceCode === reference);
if (!submission) {
  console.error(list.error ?? `No submission ${reference} at ${baseUrl}.`);
  process.exit(1);
}

const started = performance.now();
const response = await fetch(`${baseUrl}/api/submissions/${submission.id}/runs`, { method: "POST" });
if (!response.ok) {
  console.error(response.status, await response.text());
  process.exit(1);
}

const seconds = () => `${((performance.now() - started) / 1000).toFixed(2)}s`.padStart(7);

function print(event) {
  if (event.type === "run_started") {
    console.log(`${seconds()}  run ${event.runNumber} started (pause between stages: ${event.pacingMs} ms)`);
  } else if (event.type === "stage_finished") {
    const { order, label, status, durationMs, checks } = event.stage;
    const flagged = checks.filter((c) => ["BLOCK", "FIX", "REVIEW"].includes(c.severity));
    const rules = [...new Set(flagged.map((c) => c.ruleId))].join(", ");
    console.log(`${seconds()}  ${order}. ${label.padEnd(30)} ${status.padEnd(8)} ${durationMs} ms  ${rules}`);
  } else if (event.type === "run_completed") {
    const { decision, nextAction, summary } = event.run;
    console.log(`${seconds()}  DECISION: ${decision.toUpperCase()} — ${nextAction}\n         ${summary}`);
  } else if (event.type === "run_error") {
    console.log(`${seconds()}  ERROR: ${event.message}`);
    process.exitCode = 1;
  }
}

// The reply arrives in pieces; each complete line is one event.
let unfinished = "";
for await (const piece of response.body.pipeThrough(new TextDecoderStream())) {
  const lines = (unfinished + piece).split("\n");
  unfinished = lines.pop();
  lines.filter(Boolean).forEach((line) => print(JSON.parse(line)));
}
