// The decision rules, explained for someone who does not write code.
import Link from "next/link";
import { SeverityBadge, StatusBadge } from "@/components/Badge";
import PageHeader from "@/components/PageHeader";
import Reveal from "@/components/Reveal";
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
  const total = RULE_CATALOG.reduce((count, group) => count + group.rules.length, 0);

  return (
    <>
      <PageHeader
        label={`Decision rules · version ${RULES_VERSION}`}
        title="How a decision is made"
        description="Fixed rules, not guesswork: the same details give the same answer, and every answer names the rules behind it."
      >
        <Link href="/submit" className="btn-primary">
          Try it with a sample
        </Link>
        <Link href="/" className="btn-ghost">
          Back to dashboard
        </Link>
      </PageHeader>

      <section className="border-b border-frost">
        <div className="page-column py-12">
          <h2 className="text-heading-sm">Which outcome applies</h2>
          <ol className="mt-6 grid gap-x-6 md:grid-cols-2 lg:grid-cols-4">
            {OUTCOMES.map(([outcome, condition, meaning], index) => (
              <li key={condition} className="border-t border-frost py-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-heading">{index + 1}</span>
                  <StatusBadge status={outcome} />
                </div>
                <p className="mt-4 text-body font-normal">{condition}</p>
                <p className="mt-2 text-body-sm">{meaning}</p>
              </li>
            ))}
          </ol>
          <p className="callout mt-6 max-w-4xl">
            These are local checks of format, consistency, duplicates and files. VendorFlow does not
            confirm with any government or bank service that a PAN, GSTIN or account exists, and it
            does not read what is written inside documents.
          </p>
        </div>
      </section>

      <div className="page-column grid items-start gap-x-12 py-12 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav aria-label="Checking stages" className="mb-8 lg:sticky lg:top-24 lg:mb-0">
          <p className="section-label">{total} rules by stage</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 lg:block">
            {RULE_CATALOG.map(({ stage, rules }) => (
              <li key={stage} className="lg:border-t lg:border-frost lg:py-2">
                <a href={`#${stage}`} className="flex justify-between gap-3 text-body-sm hover:text-indigo-ink">
                  {stageName(stage)}
                  <span className="text-steel">{rules.length}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          {RULE_CATALOG.map(({ stage, rules }) => (
            <Reveal key={stage}>
              <section id={stage} className="pb-12">
                <h2 className="text-heading-sm">{stageName(stage)}</h2>
                <ul className="mt-4 border-t border-frost">
                  {rules.map(([id, text, effects]) => (
                    <li
                      key={id}
                      className="grid gap-2 border-b border-frost py-3 sm:grid-cols-[96px_minmax(0,1fr)_220px] sm:items-center"
                    >
                      <span className="text-caption text-steel">{id}</span>
                      <p className="text-body-sm">{text}</p>
                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        {effects.map((effect) => (
                          <SeverityBadge key={effect} severity={effect} />
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          ))}
        </div>
      </div>
    </>
  );
}
