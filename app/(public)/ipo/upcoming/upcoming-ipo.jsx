import {
  formatIpoPriceBand,
  NOT_ANNOUNCED,
  getIpoSlug,
  getIpoCompanyName,
} from "../../../../lib/services/ipo";
import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { HomeAdBanner } from "../../../../components/home-ad-banner";
import IpoTable from "../IpoTable";
import { CommonSidebar } from "../../../../components/common/common-sidebar";
import { StickySidebar } from "../../../../components/common/sticky-sidebar";
import { getBreadcrumbs } from "../../../../lib/page-data";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import InfoPopover from "../../../../components/InfoPopover";
import { LatestIpoNews } from "../latest-ipo-news";
import DhanIpoActions from "../DhanIpoActions";
import { Suspense } from "react";
import { MarketPredictionCard } from "../../../../components/common/market-prediction-card";

const pageBreadcrumbs = getBreadcrumbs("/ipo/upcoming");

export function UpcomingIpos({
  initialRows = [],
  initialNews,
  loadIpoNews,
  pagination,
  description,
  marketPredictionsPromise,
}) {
  const ipoData = initialRows.map((item) => {
    const companyName = getIpoCompanyName(item);

    return {
      id: item.CO_CODE,
      companyName,
      slug: companyName ? getIpoSlug(companyName) : null,
      issueType: item.ISSUETYPE || item.IssueType || NOT_ANNOUNCED,
      issueSize: item.IssueSize || NOT_ANNOUNCED,
      minOfferPrice: item.ISSUEPRICE,
      lotSize: item.MinQty ?? item.MINQTY ?? item.MIN_APPLN ?? item.MULTIPLES,
      openDate: item.OPENDATE || NOT_ANNOUNCED,
      closeDate: item.CLOSDATE || NOT_ANNOUNCED,
      offerPrice: formatIpoPriceBand(
        item.ISSUEPRICE,
        item.ISSUEPRI2 ?? item.ISSUEPRICE,
      ),
    };
  });

  return (
    <BootstrapPageShell>
      <div className="row g-4 align-items-start seo-layout">
        <div className="col-12 col-xl-9">
          {/* <Breadcrumbs breadcrumbs={pageBreadcrumbs} /> */}
          <div className="d-flex flex-column flex-md-row justify-content-between gap-2 mb-3 mb-xl-0">
            <div className="min-w-0">
              <Breadcrumbs breadcrumbs={pageBreadcrumbs} />
            </div>
            <div className="flex-shrink-0">
              <DhanIpoActions />
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 mb-3">
            <h1 className="fs-3 fw-bold lh-sm mb-0 text-body-emphasis">
              Upcoming IPOs
            </h1>
            <InfoPopover description={description} />
          </div>

          <div>
            <IpoTable data={ipoData} type="upcoming" pagination={pagination} />
          </div>
          <div className="mt-4">
            <HomeAdBanner format="wide" />
          </div>
          <LatestIpoNews initialNews={initialNews} loadNews={loadIpoNews} />
        </div>
        <StickySidebar as="aside" className="col-12 col-xl-3 d-flex flex-column">
          <div className="mb-3">
            <Suspense fallback={<MarketPredictionCardFallback />}>
              <MarketPredictionCard predictionPromise={marketPredictionsPromise} />
            </Suspense>
          </div>
          <div className="mb-3 order-xl-first">
            <HomeAdBanner format="rectangle" />
          </div>
          <CommonSidebar
            ariaLabel="IPO related market links"
            excludeGroups={["Index Composition", "News", "Download Historical Data", "Screener"]}
            titleOverrides={{ "Market Today": "Investor Tools" }}
            showPortfolioPromo
          />
        </StickySidebar>
      </div>
      <div className="mt-4">
        <HomeAdBanner format="leaderboard" placement="footer" />
      </div>
    </BootstrapPageShell>
  );
}

function MarketPredictionCardFallback() {
  return (
    <section
      className="overflow-hidden rounded-3 border bg-body"
      aria-label="Market prediction"
    >
      <header
        className="px-3 py-3 text-white"
        style={{ backgroundColor: "#102344" }}
      >
        <h2 className="h6 fw-bold mb-0">Market prediction</h2>
      </header>
      <p className="small text-secondary p-3 mb-0">Loading predictions…</p>
    </section>
  );
}
