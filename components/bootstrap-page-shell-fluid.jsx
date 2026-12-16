export function BootstrapPageShellFluid({ children, header }) {
  return (
    <section className="bootstrap-page-shell bg-transparent">
      {header}
      <div className="container-fluid py-2 ">{children}</div>
    </section>
  );
}
