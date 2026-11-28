// Root layout: the frame (header and footer) shared by every page.
import { Inter_Tight } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import "./globals.css";

// design.md uses the paid font "sohne-var"; Inter Tight is its listed substitute.
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "VendorFlow — Vendor onboarding",
    template: "%s — VendorFlow",
  },
  description:
    "Automated vendor onboarding: submission, local verification checks, and an explained decision.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${interTight.variable} antialiased`}>
      <body className="flex min-h-screen flex-col font-sans">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-pure-white focus:p-3 focus:text-indigo-ink"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
