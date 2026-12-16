export default function SharePriceDetailLoading() {
  // data-route-loading keeps the header RouteProgressBar running until the
  // real page replaces this skeleton.
  return (
    <main id="main-content" className="share-price-detail-page" aria-busy="true" data-route-loading>
      <div className="sticky-top top-0 z-3 bg-body border-bottom shadow-sm overflow-hidden">
        <div className="container-fluid d-flex align-items-center overflow-hidden px-2 px-md-4">
          <div
            className="d-flex flex-nowrap gap-3 py-2 flex-grow-1 overflow-auto overflow-y-hidden"
            style={{
              minWidth: 0,
              scrollbarWidth: "none",
              WebkitOverflowScrolling: "touch",
            }}
          >
            <div className="skeleton rounded-pill" style={{ height: 24, width: 54 }} aria-hidden="true" />
            <div className="skeleton rounded-pill" style={{ height: 24, width: 62 }} aria-hidden="true" />
            <div className="skeleton rounded-pill" style={{ height: 24, width: 76 }} aria-hidden="true" />
            <div className="skeleton rounded-pill" style={{ height: 24, width: 92 }} aria-hidden="true" />
            <div className="skeleton rounded-pill" style={{ height: 24, width: 78 }} aria-hidden="true" />
          </div>
          <div className="ms-auto ps-1 ps-md-2">
            <div className="skeleton rounded-pill" style={{ height: 32, width: 32 }} aria-hidden="true" />
          </div>
        </div>
      </div>

      <section className="bootstrap-page-shell bg-transparent">
        <div className="container-fluid p-3 p-md-4">
          <div className="row g-3 g-lg-4 align-items-start">
            <div className="col-12">
              <div className="skeleton rounded-pill mb-3" style={{ height: 12, width: 180 }} aria-hidden="true" />
              <div className="skeleton rounded-3" style={{ height: 42, maxWidth: 420 }} aria-hidden="true" />
            </div>

            <div className="col-12">
              <section
                className="rounded-2 text-white p-3 p-lg-4 overflow-hidden"
                style={{ background: "#132655" }}
                aria-label="Loading stock summary"
              >
                <div className="row g-4 align-items-center">
                  <div className="col-xl-4">
                    <div className="skeleton rounded-pill mb-3" style={{ height: 12, width: 220 }} aria-hidden="true" />
                    <div className="skeleton rounded-3 mb-2" style={{ height: 44, width: 180 }} aria-hidden="true" />
                    <div className="skeleton rounded-pill" style={{ height: 12, width: 120 }} aria-hidden="true" />
                  </div>

                  <div className="col-xl-4 d-flex justify-content-center">
                    <div
                      className="d-flex align-items-center justify-content-center rounded-circle border border-light border-opacity-25"
                      style={{ height: 160, width: 160 }}
                    >
                      <div className="skeleton rounded-circle" style={{ height: 118, width: 118 }} aria-hidden="true" />
                    </div>
                  </div>

                  <div className="col-xl-4">
                    <div className="row g-3">
                      <div className="col-sm-6">
                        <div className="rounded-2 p-3" style={{ background: "rgba(255,255,255,0.14)" }}>
                          <div className="skeleton rounded-pill mb-3" style={{ height: 12, width: 110 }} aria-hidden="true" />
                          <div className="skeleton rounded-3 mb-2" style={{ height: 28, width: 84 }} aria-hidden="true" />
                          <div className="skeleton rounded-pill" style={{ height: 4, width: "100%" }} aria-hidden="true" />
                        </div>
                      </div>
                      <div className="col-sm-6">
                        <div className="rounded-2 p-3" style={{ background: "rgba(255,255,255,0.14)" }}>
                          <div className="skeleton rounded-pill mb-3" style={{ height: 12, width: 92 }} aria-hidden="true" />
                          <div className="skeleton rounded-3 mb-2" style={{ height: 28, width: 84 }} aria-hidden="true" />
                          <div className="skeleton rounded-pill" style={{ height: 4, width: "100%" }} aria-hidden="true" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            <div className="col-lg-4">
              <div className="border rounded-3 bg-body p-3 h-100">
                <div className="skeleton rounded-pill mb-4" style={{ height: 14, width: 128 }} aria-hidden="true" />
                <div className="row g-3">
                  <div className="col-4">
                    <div className="skeleton rounded-pill mb-2" style={{ height: 10, width: "70%" }} aria-hidden="true" />
                    <div className="skeleton rounded-3" style={{ height: 22, width: "85%" }} aria-hidden="true" />
                  </div>
                  <div className="col-4">
                    <div className="skeleton rounded-pill mb-2" style={{ height: 10, width: "70%" }} aria-hidden="true" />
                    <div className="skeleton rounded-3" style={{ height: 22, width: "85%" }} aria-hidden="true" />
                  </div>
                  <div className="col-4">
                    <div className="skeleton rounded-pill mb-2" style={{ height: 10, width: "70%" }} aria-hidden="true" />
                    <div className="skeleton rounded-3" style={{ height: 22, width: "85%" }} aria-hidden="true" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="d-flex justify-content-between mb-2">
                    <div className="skeleton rounded-pill" style={{ height: 10, width: 90 }} aria-hidden="true" />
                    <div className="skeleton rounded-pill" style={{ height: 10, width: 90 }} aria-hidden="true" />
                  </div>
                  <div className="skeleton rounded-pill" style={{ height: 8, width: "100%" }} aria-hidden="true" />
                </div>
                <div className="mt-4">
                  <div className="d-flex justify-content-between mb-2">
                    <div className="skeleton rounded-pill" style={{ height: 10, width: 90 }} aria-hidden="true" />
                    <div className="skeleton rounded-pill" style={{ height: 10, width: 90 }} aria-hidden="true" />
                  </div>
                  <div className="skeleton rounded-pill" style={{ height: 8, width: "100%" }} aria-hidden="true" />
                </div>
                <div className="d-flex gap-2 mt-4">
                  <div className="skeleton rounded-pill flex-fill" style={{ height: 34 }} aria-hidden="true" />
                  <div className="skeleton rounded-pill flex-fill" style={{ height: 34 }} aria-hidden="true" />
                </div>
              </div>
            </div>

            <div className="col-lg-8">
              <div className="border rounded-3 bg-body p-3 h-100">
                <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
                  <div>
                    <div className="skeleton rounded-pill mb-2" style={{ height: 12, width: 140 }} aria-hidden="true" />
                    <div className="skeleton rounded-pill" style={{ height: 10, width: 90 }} aria-hidden="true" />
                  </div>
                  <div className="d-flex gap-2">
                    <div className="skeleton rounded-pill" style={{ height: 30, width: 42 }} aria-hidden="true" />
                    <div className="skeleton rounded-pill" style={{ height: 30, width: 42 }} aria-hidden="true" />
                    <div className="skeleton rounded-pill" style={{ height: 30, width: 42 }} aria-hidden="true" />
                  </div>
                </div>
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 bg-body-tertiary"
                  style={{ height: 280 }}
                >
                  <div className="text-center">
                    <div className="skeleton rounded-circle mx-auto mb-3" style={{ height: 28, width: 28 }} aria-hidden="true" />
                    <div className="small text-secondary">Loading stock chart...</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12">
              <div className="border rounded-3 bg-body p-3">
                <div className="row g-3">
                  <div className="col-md-4">
                    <div className="skeleton rounded-pill mb-2" style={{ height: 12, width: 110 }} aria-hidden="true" />
                    <div className="skeleton rounded-3" style={{ height: 24, width: 72 }} aria-hidden="true" />
                  </div>
                  <div className="col-md-4">
                    <div className="skeleton rounded-pill mb-2" style={{ height: 12, width: 110 }} aria-hidden="true" />
                    <div className="skeleton rounded-3" style={{ height: 24, width: 72 }} aria-hidden="true" />
                  </div>
                  <div className="col-md-4">
                    <div className="skeleton rounded-pill mb-2" style={{ height: 12, width: 110 }} aria-hidden="true" />
                    <div className="skeleton rounded-3" style={{ height: 24, width: 72 }} aria-hidden="true" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
