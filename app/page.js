// Home page: the procurement dashboard.
import Link from "next/link";
import Dashboard from "@/components/Dashboard";
import IdentifierPlayground from "@/components/IdentifierPlayground";
import PageHeader from "@/components/PageHeader";
import PipelineExplorer from "@/components/PipelineExplorer";

export default function HomePage() {
  return (
    <>
      <PageHeader
        label="Vendor onboarding"
        title="From vendor submission to a decision you can explain."
        description="Nine checking stages, and every outcome names the rules behind it."
        aside={<IdentifierPlayground />}
      >
        <Link href="/submit" className="btn-primary">
          Submit a vendor
        </Link>
        <Link href="/rules" className="btn-ghost">
          How decisions are made
        </Link>
      </PageHeader>
      <Dashboard />
      <section className="border-t border-frost">
        <div className="page-column py-12 md:py-16">
          <p className="section-label">Explore the process</p>
          <h2 className="mt-3 text-heading">Nine stages, in order</h2>
          <div className="mt-8">
            <PipelineExplorer />
          </div>
        </div>
      </section>
    </>
  );
}
