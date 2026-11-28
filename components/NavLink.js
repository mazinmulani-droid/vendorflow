"use client";
// A menu link that is underlined in indigo when you are on that page.
// It runs in the browser because it needs to know the current address.
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLink({ href, children }) {
  const isActive = usePathname() === href;

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`border-b py-1 text-body-sm font-normal ${
        isActive
          ? "border-indigo-ink text-indigo-ink"
          : "border-transparent text-midnight-ink hover:text-indigo-ink"
      }`}
    >
      {children}
    </Link>
  );
}
