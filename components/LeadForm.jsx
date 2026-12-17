import { LayoutLink as Link } from "./layout-link";

export default function LeadForm({
  source = "",
  page = "",
  download = "0",
  buttonText = "Submit",
  layout = "default",
}) {
  const isSidebar = layout === "sidebar";

  return (
    <div className={`rounded-3${isSidebar ? " lead-form-sidebar" : ""}`}>
      <form
        method="POST"
        className={`overflow-hidden rounded-3 border ${isSidebar ? "border-secondary-subtle bg-body" : "border-warning"}`}
      >
        {isSidebar && (
          <header
            className="px-3 py-3 text-white"
            style={{ backgroundColor: "#102344" }}
          >
            <h2 className="h6 fw-bold mb-1">Get daily prediction &amp; stock advice</h2>
            <p className="small mb-0">Delivered on your mobile.</p>
          </header>
        )}
        <div
          className={
            isSidebar ? "p-3" : "border rounded-3 m-2 bg-warning bg-opacity-25 p-2"
          }
        >
          <div className={`row ${isSidebar ? "g-2" : "g-3"}`}>
            {!isSidebar && (
              <div className="col-12">
                <h2 className="fs-4 text-body-emphasis text-center">
                  <small>
                    Get Daily Prediction & Stocks Advise On <br />
                    Your Mobile
                  </small>
                </h2>
              </div>
            )}

            <div className={isSidebar ? "col-12" : "col-md-4"}>
              <div className="input-group">
                <span className={`input-group-text${isSidebar ? " bg-body-secondary border-secondary-subtle text-secondary" : ""}`}>
                  <i className="fa-solid fa-user" aria-hidden="true" />
                </span>
                <input
                  name="name"
                  type="text"
                  className={`form-control${isSidebar ? " bg-body-secondary border-secondary-subtle" : ""}`}
                  placeholder="Full Name"
                  required
                />
              </div>
            </div>

            <div className={isSidebar ? "col-12" : "col-md-4"}>
              <div className="input-group">
                <span className={`input-group-text${isSidebar ? " bg-body-secondary border-secondary-subtle text-secondary" : ""}`}>
                  <i className="fa-solid fa-envelope" aria-hidden="true" />
                </span>
                <input
                  name="email"
                  type="email"
                  className={`form-control${isSidebar ? " bg-body-secondary border-secondary-subtle" : ""}`}
                  placeholder="E-Mail"
                  required
                />
              </div>
            </div>

            <div className={isSidebar ? "col-12" : "col-md-4"}>
              <div className="input-group">
                <span className={`input-group-text${isSidebar ? " bg-body-secondary border-secondary-subtle text-secondary" : ""}`}>
                  <i
                    className="fa-solid fa-mobile-screen-button"
                    aria-hidden="true"
                  />
                </span>
                <input
                  name="phone"
                  type="tel"
                  maxLength={10}
                  className={`form-control${isSidebar ? " bg-body-secondary border-secondary-subtle" : ""}`}
                  placeholder="Contact Number"
                  required
                />
              </div>
            </div>

            <div className="col-12">
              <input type="hidden" value={source} name="source" />
              <input type="hidden" value={page} name="page" />
              <input type="hidden" value={download} name="download" />
              <input
                className="form-check-input"
                type="checkbox"
                name="tterms"
                value="accepted"
                aria-label="I agree to the Terms & Conditions"
                required
              />{" "}
              <label className="small">
                I agree to the{" "}
                <Link
                  className="fw-bold text-decoration-underline"
                  href="/terms-and-conditions"
                >
                  Terms &amp; Conditions
                </Link>
              </label>
              <br />
              <button
                className={`btn ${isSidebar ? "btn-primary" : "btn-success"} mt-2 w-100 fw-bold`}
                name="tsubmit_buy"
                type="submit"
              >
                {buttonText}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
