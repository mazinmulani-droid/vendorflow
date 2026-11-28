// The title block at the top of a page: small label, heading, short description
// and the page's actions.
export default function PageHeader({ label, title, description, children }) {
  return (
    <section className="border-b border-frost">
      <div className="page-column py-12 md:py-16">
        <p className="section-label">{label}</p>
        <h1 className="mt-3 max-w-4xl break-words text-heading md:text-heading-lg">{title}</h1>
        {description && <p className="mt-6 max-w-2xl text-body-lg text-slate">{description}</p>}
        {children && <div className="mt-8 flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </section>
  );
}
