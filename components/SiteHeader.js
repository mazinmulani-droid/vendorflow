// Top navigation bar: wordmark, menu link, and the two main actions.
import Link from "next/link";
import NavLink from "@/components/NavLink";

export default function SiteHeader() {
  return (
    <header className="border-b border-frost">
      <div className="page-column flex min-h-[76px] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-heading-sm font-wordmark">
            VendorFlow
          </Link>
          <nav aria-label="Main">
            <NavLink href="/">Dashboard</NavLink>
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/rules" className="btn-ghost">
            Decision rules
          </Link>
          <Link href="/submit" className="btn-primary">
            New vendor
          </Link>
        </div>
      </div>
    </header>
  );
}
