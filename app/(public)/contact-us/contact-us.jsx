import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { getServerSession } from "../../../lib/auth/server-session";
import { getBreadcrumbs } from "../../../lib/page-data";
import { ContactForm } from "./contact-form";

const pageBreadcrumbs = getBreadcrumbs("/contact-us");
const officeAddress = "A-488, Vidhyut Nagar, Ajmer Road, Jaipur, Rajasthan 302019";

export async function ContactUs() {
  const session = await getServerSession();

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
            <div className="col-12">
              <iframe
                src={`https://www.google.com/maps?q=${encodeURIComponent(officeAddress)}&output=embed`}
                className="d-block w-100 border-0 shadow-sm"
                style={{ height: "clamp(240px, 26vw, 340px)" }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="EquityPandit Jaipur office location"
              />
            </div>

            {/* Office Address */}
            <div className="col-12 col-md-6">
              <div className="card border-0 shadow-sm rounded-0">
                <h2 className="fs-5 fw-bold mb-3 text-body-emphasis">Rajasthan</h2>

                <p className="text-body-emphasis mb-3">
                  {officeAddress}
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
            <div className="col-12 col-md-6">
              <div className="card border-0 shadow-sm rounded-0">
                {session?.token ? (
                  <ContactForm />
                ) : (
                  <>
                    <p className="text-body-emphasis mb-3">
                      Please sign in to send us a message.
                    </p>
                    <button type="button" className="btn btn-primary w-100" data-open-login>
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </BootstrapPageShell>
  );
}
