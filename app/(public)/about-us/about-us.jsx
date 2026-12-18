import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { getBreadcrumbs } from "../../../lib/page-data";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import { StickySidebar } from "../../../components/common/sticky-sidebar";

const pageBreadcrumbs = getBreadcrumbs("/about-us");

export function AboutUs() {
  return (
    <BootstrapPageShell>
      <div className="row g-0 align-items-start">
        <div className="col-xl-12">
          <Breadcrumbs breadcrumbs={pageBreadcrumbs} />
          <h1 className="fs-3 fw-bold lh-sm text-body-emphasis">
            About Us
          </h1>
          <div className="row g-0 mt-3">
            {/* Main Content */}
            <div className="col-xl-9">
              <p className="text-body-emphasis">
                <strong>EquityPandit</strong> is a{" "}
                <strong>media and data platform</strong> focused on delivering
                trusted, timely, and actionable information to stock market
                investors.
              </p>

              <p className="text-body-emphasis">
                With over 20 years of experience, we've built a strong
                reputation for simplifying stock markets for{" "}
                <strong>retail investors</strong>, traders, and market
                enthusiasts across the country. Our mission is to{" "}
                <strong>bridge the knowledge gap</strong> by providing access to
                quality news, data-driven insights, and intelligent tools that
                support confident and informed investing.
              </p>

              <h2 className="fs-4 fw-bold mt-5 mb-3 text-body-emphasis">What We Do</h2>

              <p className="text-body-emphasis">
                At EquityPandit, we do{" "}
                <strong>not offer financial advice or trading services</strong>.
                Instead, we empower our users by offering:
              </p>

              <ul className="text-body-emphasis">
                <li className="mb-3">
                  <h3 className="fs-5 fw-bold text-body-emphasis">Daily Market News & Analysis</h3>
                  Stay up to date with key movements in the Indian and global
                  markets, including updates on <strong>Nifty</strong>,{" "}
                  <strong>Bank Nifty</strong>, <strong>Sensex</strong>, and
                  more.
                </li>

                <li className="mb-3">
                  <h3 className="fs-5 fw-bold text-body-emphasis">Data Tools & Stock Scanners</h3>
                  Access powerful screeners to filter stocks based on price,
                  volume, breakouts, 52-week highs/lows, candlestick patterns,
                  technical indicators, and more.
                </li>

                <li className="mb-3">
                  <h3 className="fs-5 fw-bold text-body-emphasis">Market Data & Technical Trends</h3>
                  Get near real-time stock prices and chart-based trend analysis
                  to track market momentum and identify trading opportunities.
                </li>

                <li className="mb-3">
                  <h3 className="fs-5 fw-bold text-body-emphasis">Editorial Insights & Educational Content</h3>
                  Our content is crafted to help investors understand complex
                  market movements, company updates, and macroeconomic events —
                  all in simple language.
                </li>
              </ul>

              <h2 className="fs-4 fw-bold mt-5 mb-3 text-body-emphasis">
                Why Lakhs of Indian Investors Trust Us
              </h2>

              <p className="text-body-emphasis">
                For more than two decades,{" "}
                <strong>
                  EquityPandit has stood as a reliable voice in the Indian
                  financial ecosystem
                </strong>
                , committed to transparency, independence, and accuracy.
              </p>

              <ul className="text-body-emphasis">
                <li className="mb-2">
                  We focus on <strong>educating and informing</strong>, not
                  influencing decisions.
                </li>

                <li className="mb-2">
                  Our tools are <strong>built for retail users</strong> — no
                  jargon, just clarity.
                </li>

                <li className="mb-2">
                  We serve a growing community of traders, long-term investors,
                  analysts, and financial learners.
                </li>
              </ul>

              <p className="text-body-emphasis">
                Whether you're just starting your investing journey or are a
                seasoned trader looking for smarter tools,{" "}
                <strong>
                  EquityPandit is your go-to platform for news, analysis, and
                  data-oriented market intelligence.
                </strong>
              </p>

              <p className="text-body-emphasis">
                Join the community that's been powering smarter investing for
                over 20 years — only at <strong>EquityPandit</strong>.
              </p>

              <p className="text-body-emphasis">
                EquityPandit Media Corp. does not offer investment tips or
                advisory services and bears no responsibility for any actions
                taken based on the research content available on this website.
              </p>

              <p className="text-body-emphasis">
                All analysis and research published on the platform are solely
                provided by EquityPandit Financial Services Pvt. Ltd. SEBI
                Registration Number INA000006688. BSE Membership ID: 1684.
              </p>
            </div>

            {/* Sidebar */}
            <StickySidebar as="aside" className="col-12 col-xl-3">
              <div className="card shadow-sm mb-3 rounded-0">
                <h2 className="fs-5 fw-bold mb-3 text-body-emphasis">Contact Us</h2>

                <p className="text-body-emphasis mb-2">
                  <i className="fa fa-phone me-2"></i>
                  8000816688
                </p>

                <p className="text-body-emphasis mb-0">
                  <i className="fa fa-envelope me-2"></i>
                  support@equitypandit.com
                </p>
              </div>

              <div className="card shadow-sm mb-3 rounded-0">
                <h2 className="fs-5 fw-bold mb-3 text-body-emphasis">Office</h2>

                <p className="text-body-emphasis mb-0">
                  A-488, Vidhyut Nagar, Ajmer Road, Jaipur (Rajasthan) - 302019
                </p>
              </div>
            </StickySidebar>
          </div>
        </div>
      </div>
    </BootstrapPageShell>
  );
}
