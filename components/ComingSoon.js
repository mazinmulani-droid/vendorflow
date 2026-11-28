// Honest placeholder for pages that a later phase will build.
import Link from "next/link";

export default function ComingSoon({ label, title, description }) {
  return (
    <section className="page-column py-16 md:py-24">
      <p className="section-label">{label}</p>
      <h1 className="mt-4 max-w-3xl text-heading md:text-heading-lg">
        {title}
      </h1>
      <p className="mt-8 max-w-2xl text-body-lg">{description}</p>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/" className="btn-primary">
          Back to dashboard
        </Link>
      </div>
    </section>
  );
}
