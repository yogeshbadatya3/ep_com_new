// Card shown while a section's data loads: the section title stays visible
// and the body shows a spinner.
export function SectionLoadingCard({ headingTag: Heading = "h2", title }) {
  return (
    <article
      className="border rounded-3 bg-body overflow-hidden"
      aria-busy="true"
    >
      {title ? (
        <div className="px-3 pt-3 pb-2">
          <Heading className="fs-6 fw-bold mb-0 text-body-emphasis">
            {title}
          </Heading>
        </div>
      ) : null}
      <div className="d-flex align-items-center justify-content-center gap-2 px-3 py-4 text-secondary small">
        <span
          className="spinner-border spinner-border-sm"
          aria-hidden="true"
        />
        Loading...
      </div>
    </article>
  );
}
