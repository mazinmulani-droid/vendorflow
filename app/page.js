// Home page. In Phase 5 this becomes the dashboard of submissions and runs.
import Link from "next/link";
import SystemStatus from "@/components/SystemStatus";
import { PIPELINE_STAGES } from "@/lib/constants";

export default function HomePage() {
  return (
    <>
      <section className="page-column py-16 md:py-24">
        <p className="section-label">Vendor onboarding</p>
        <h1 className="mt-4 max-w-4xl text-heading md:text-display">
          From vendor submission to a decision you can explain.
        </h1>
        <p className="mt-8 max-w-2xl text-subheading text-slate">
          Approved, Pending or Rejected, with every rule behind the outcome
          visible.
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link href="/submit" className="btn-primary">
            Submit a vendor
          </Link>
          <Link href="/rules" className="btn-ghost">
            View decision rules
          </Link>
        </div>
      </section>

      <section className="border-t border-frost">
        <div className="page-column py-16 md:py-24">
          <p className="section-label">Build status</p>
          <h2 className="mt-4 text-heading">What is running right now</h2>
          <div className="mt-8">
            <SystemStatus />
          </div>
        </div>
      </section>

      <section className="border-t border-frost">
        <div className="page-column py-16 md:py-24">
          <p className="section-label">Planned workflow</p>
          <h2 className="mt-4 text-heading">
            The stages each submission will go through
          </h2>
          <ol className="mt-8 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {PIPELINE_STAGES.map((stage, index) => (
              <li key={stage.key} className="py-6">
                <span className="tag">Stage {index + 1}</span>
                <h3 className="mt-2 text-heading-sm">{stage.label}</h3>
                <p className="mt-2 text-body text-midnight-ink">
                  {stage.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
