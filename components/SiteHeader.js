// Top navigation bar: wordmark, menu links and the main action. It stays in view
// on wider screens. On phones the menu moves to its own line.
import Link from "next/link";
import Icon from "@/components/Icon";
import NavLink from "@/components/NavLink";

export default function SiteHeader() {
  return (
    <header className="z-40 border-b border-frost bg-pure-white md:sticky md:top-0">
      <div className="page-column flex min-h-[76px] flex-wrap items-center gap-x-8 gap-y-2 py-3">
        <Link href="/" className="text-heading-sm font-wordmark">
          VendorFlow
        </Link>
        <nav aria-label="Main" className="order-last flex w-full gap-4 md:order-none md:w-auto">
          <NavLink href="/">Dashboard</NavLink>
          <NavLink href="/rules">Decision rules</NavLink>
        </nav>
        <Link href="/submit" className="btn-primary btn-compact ml-auto">
          New vendor
          <Icon name="chevron" />
        </Link>
      </div>
    </header>
  );
}
