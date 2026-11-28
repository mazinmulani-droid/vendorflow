// The title block at the top of a page: small label, heading, short description
// and the page's actions, with an optional panel beside them on wide screens.
export default function PageHeader({ label, title, description, aside, children }) {
  return (
    <section className="border-b border-frost">
      <div
        className={`page-column py-12 md:py-16 ${
          aside ? "grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_520px]" : ""
        }`}
      >
        <div>
          <p className="section-label">{label}</p>
          <h1 className="mt-3 max-w-4xl break-words text-heading md:text-heading-lg">{title}</h1>
          {description && <p className="mt-6 max-w-2xl text-body-lg text-slate">{description}</p>}
          {children && <div className="mt-8 flex flex-wrap items-center gap-2">{children}</div>}
        </div>
        {aside && <div className="min-w-0">{aside}</div>}
      </div>
    </section>
  );
}
