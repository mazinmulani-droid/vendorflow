// Sends a synthetic demo submission to a running copy of the app.
//   npm run submit:sample -- happy_path
//   npm run submit:sample -- disguised_document http://localhost:3000
import { sampleFile } from "../lib/samples/files.js";
import { buildScenario, SCENARIOS } from "../lib/samples/scenarios.js";

const [key = "happy_path", baseUrl = "http://localhost:3000"] = process.argv.slice(2);

if (!SCENARIOS.some((scenario) => scenario.key === key)) {
  console.error(`Unknown scenario. Choose one of: ${SCENARIOS.map((s) => s.key).join(", ")}`);
  process.exit(1);
}

const { documents, ...fields } = buildScenario(key);
const formData = new FormData();
formData.set("scenarioKey", key);
for (const [name, value] of Object.entries(fields)) formData.set(name, String(value));
for (const document of documents) formData.set(document.docType, sampleFile(document, fields));

const response = await fetch(`${baseUrl}/api/submissions`, { method: "POST", body: formData });
console.log(response.status, await response.text());
process.exitCode = response.ok ? 0 : 1;
