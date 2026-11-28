// Shown for an address that does not exist.
import Link from "next/link";
import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PageHeader
      label="Error 404"
      title="This page does not exist."
      description="The address may be mistyped, or the page may have moved."
    >
      <Link href="/" className="btn-primary">
        Go to dashboard
      </Link>
      <Link href="/submit" className="btn-ghost">
        Submit a vendor
      </Link>
    </PageHeader>
  );
}
