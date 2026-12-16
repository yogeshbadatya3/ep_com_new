export function BootstrapPageShell({ children, header }) {
  return (
    <section className="bootstrap-page-shell bg-transparent">
      {header}
      <div className="container-fluid px-2 px-xl-4 py-3 py-xl-4">
        {children}
      </div>
    </section>
  );
}
