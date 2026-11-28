// Home page: the procurement dashboard.
import Link from "next/link";
import Dashboard from "@/components/Dashboard";
import PageHeader from "@/components/PageHeader";

export default function HomePage() {
  return (
    <>
      <PageHeader
        label="Vendor onboarding"
        title="From vendor submission to a decision you can explain."
        description="Nine checking stages, and every outcome names the rules behind it."
      >
        <Link href="/submit" className="btn-primary">
          Submit a vendor
        </Link>
        <Link href="/rules" className="btn-ghost">
          How decisions are made
        </Link>
      </PageHeader>
      <Dashboard />
    </>
  );
}
