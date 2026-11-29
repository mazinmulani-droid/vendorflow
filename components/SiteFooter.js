// Footer band: what the app is, where to go, and plainly what it does not verify.
import Link from "next/link";
import { RULES_VERSION } from "@/lib/constants";

const PAGES = [
  ["/", "Dashboard"],
  ["/submit", "New vendor"],
  ["/rules", "Decision rules"],
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-frost bg-mist">
      <div className="page-column grid gap-8 py-12 md:grid-cols-[2fr_1fr_2fr]">
        <div>
          <p className="text-body-lg font-wordmark">VendorFlow</p>
          <p className="mt-2 max-w-sm text-body-sm">
            Vendor onboarding from submission to an explained decision. A case-study demonstration
            that uses synthetic data.
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="section-label">Pages</p>
          <ul className="mt-3 grid gap-2">
            {PAGES.map(([href, text]) => (
              <li key={href}>
                <Link href={href} className="text-body-sm hover:text-indigo-ink">
                  {text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="section-label">What is not verified</p>
          <p className="mt-3 max-w-md text-body-sm">
            There is no external PAN, GST or bank account verification, and document contents are
            not read. Decisions come from local checks only.
          </p>
        </div>
      </div>
      <div className="page-column flex flex-wrap justify-between gap-2 border-t border-frost py-4 text-caption text-steel">
        <span>Synthetic data only. Do not enter real details.</span>
        <span>Rules version {RULES_VERSION}</span>
      </div>
    </footer>
  );
}
