// Top navigation bar: logo, menu links and the main action. It stays in view
// on wider screens. On phones the menu moves to its own line.
import Link from "next/link";
import CommandMenu from "@/components/CommandMenu";
import Icon from "@/components/Icon";
import Logo from "@/components/Logo";
import NavLink from "@/components/NavLink";

export default function SiteHeader() {
  return (
    <header className="z-40 border-b border-frost bg-pure-white md:sticky md:top-0">
      <div className="page-column flex min-h-[76px] flex-wrap items-center gap-x-2 gap-y-2 py-3 md:gap-x-8">
        <Link href="/" aria-label="VendorFlow home" className="logo-link">
          <Logo />
        </Link>
        <nav aria-label="Main" className="order-last flex w-full gap-4 md:order-none md:w-auto">
          <NavLink href="/">Dashboard</NavLink>
          <NavLink href="/rules">Decision rules</NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <CommandMenu />
          <Link href="/submit" className="btn-primary btn-compact">
            New vendor
            <Icon name="chevron" className="hidden sm:block" />
          </Link>
        </div>
      </div>
    </header>
  );
}
