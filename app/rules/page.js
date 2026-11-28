// The decision rules, explained for someone who does not write code.
import Link from "next/link";
import { SeverityBadge, StatusBadge } from "@/components/Badge";
import { PIPELINE_STAGES, RULES_VERSION } from "@/lib/constants";
import { RULE_CATALOG } from "@/lib/rules-catalog";

export const metadata = { title: "Decision rules" };

// Checked from top to bottom: the first line that applies decides.
const OUTCOMES = [
  ["rejected", "Any blocking issue", "An identity contradiction or a sign of fraud. The application is closed."],
  ["pending", "Otherwise, anything the vendor must fix", "The vendor is asked for exactly those corrections."],
  ["pending", "Otherwise, anything needing review", "A person in procurement looks before it goes further."],
  ["approved", "Otherwise", "Passed all local checks. External verification is still required before payment."],
];

const stageName = (key) => PIPELINE_STAGES.find((stage) => stage.key === key).label;

export default function RulesPage() {
  return (
    <>
      <section className="page-column py-12">
        <p className="section-label">Decision rules · version {RULES_VERSION}</p>
        <h1 className="mt-2 text-heading md:text-heading-lg">How a decision is made</h1>
        <p className="mt-4 max-w-3xl text-body-lg">
          Fixed rules, not guesswork: the same details give the same answer, and every answer names
          the rules behind it.
        </p>
        <ol className="mt-8 max-w-4xl">
          {OUTCOMES.map(([outcome, condition, meaning], index) => (
            <li
              key={condition}
              className="grid gap-2 border-t border-frost py-4 sm:grid-cols-[40px_140px_1fr]"
            >
              <span className="text-body-sm text-steel">{index + 1}</span>
              <div>
                <StatusBadge status={outcome} />
              </div>
              <p className="text-body">
                <span className="font-normal">{condition}.</span> {meaning}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-4xl bg-periwinkle-wash p-4 text-body-sm">
          These are local checks of format, consistency, duplicates and files. VendorFlow does not
          confirm with any government or bank service that a PAN, GSTIN or account exists, and it
          does not read what is written inside documents.
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link href="/submit" className="btn-primary">
            Try it with a sample
          </Link>
          <Link href="/" className="btn-ghost">
            Back to dashboard
          </Link>
        </div>
      </section>

      {RULE_CATALOG.map(({ stage, rules }) => (
        <section key={stage} className="border-t border-frost">
          <div className="page-column py-12">
            <h2 className="text-heading-sm">{stageName(stage)}</h2>
            <ul className="mt-4 max-w-4xl">
              {rules.map(([id, text, effects]) => (
                <li
                  key={id}
                  className="grid gap-2 border-t border-frost py-3 sm:grid-cols-[100px_1fr_200px]"
                >
                  <span className="text-caption text-steel">{id}</span>
                  <p className="text-body-sm">{text}</p>
                  <div className="flex flex-wrap items-start gap-2">
                    {effects.map((effect) => (
                      <SeverityBadge key={effect} severity={effect} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </>
  );
}
