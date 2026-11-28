// Home page: the procurement dashboard.
import Link from "next/link";
import Dashboard from "@/components/Dashboard";

export default function HomePage() {
  return (
    <>
      <section className="page-column py-12">
        <p className="section-label">Vendor onboarding</p>
        <h1 className="mt-2 max-w-4xl text-heading md:text-heading-lg">
          From vendor submission to a decision you can explain.
        </h1>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link href="/submit" className="btn-primary">
            Submit a vendor
          </Link>
          <Link href="/rules" className="btn-ghost">
            How decisions are made
          </Link>
        </div>
      </section>
      <Dashboard />
    </>
  );
}
