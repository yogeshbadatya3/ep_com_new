import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { getBreadcrumbs } from "../../../lib/page-data";

const pageBreadcrumbs = getBreadcrumbs("/contact-us");

export function ContactUs() {
  return (
    <BootstrapPageShell>
      <div className="row g-0 align-items-start">
        <div className="col-xl-12">
          <Breadcrumbs breadcrumbs={pageBreadcrumbs} />
          <h1 className="fs-3 fw-bold lh-sm mb-1 text-body-emphasis">
            Contact Us
          </h1>
          <div className="row g-3 mt-3">
            {/* Google Map */}
            <div className="col-xl-4">
              <div className="ratio ratio-4x3 shadow-sm rounded-0 overflow-hidden">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d3720.0198979020015!2d72.7857393!3d21.1913685!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be04dd24d17279b%3A0x28c1287f18dfae96!2sEquitypandit!5e0!3m2!1sen!2sin!4v1613716420927!5m2!1sen!2sin"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="EquityPandit Location"
                />
              </div>
            </div>

            {/* Office Address */}
            <div className="col-xl-4">
              <div className="card border-0 shadow-sm rounded-0">
                <h2 className="fs-5 fw-bold mb-3 text-body-emphasis">Rajasthan</h2>

                <p className="text-body-emphasis mb-3">
                  A-488, Vidhyut Nagar Ajmer Road Jaipur, Rajasthan (302019)
                </p>

                <h2 className="fs-6 fw-bold text-body-emphasis">
                  <a
                    href="mailto:info@equitypandit.com"
                    aria-label="Email: info@equitypandit.com"
                    className="text-decoration-none"
                  >
                    info@equitypandit.com
                  </a>
                </h2>
              </div>
            </div>

            {/* Contact Form */}
            <div className="col-xl-4">
              <div className="card border-0 shadow-sm rounded-0">
                <form>
                  <div className="mb-3">
                    <label htmlFor="name" className="form-label text-body-emphasis">
                      Your Name <span className="text-danger">*</span>
                    </label>
                    <input
                      id="name"
                      type="text"
                      className="form-control"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="email" className="form-label text-body-emphasis">
                      Your Email <span className="text-danger">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      className="form-control"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="mobile" className="form-label text-body-emphasis">
                      Your Mobile <span className="text-danger">*</span>
                    </label>
                    <input
                      id="mobile"
                      type="tel"
                      className="form-control"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="message" className="form-label text-body-emphasis">
                      Your Message <span className="text-danger">*</span>
                    </label>
                    <textarea
                      id="message"
                      rows={5}
                      className="form-control"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn bg-primary text-white w-100"
                  >
                    Send
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BootstrapPageShell>
  );
}
