import { ScreenerSidebar } from "./common/common-sidebar";
import { StickySidebar } from "./common/sticky-sidebar";
import { HomeAdBanner } from "./home-ad-banner";
import { MarketMoverContent } from "./market-mover-content";

export function ScreenerResultsLayout({ children, content }) {
  return (
    <div className="row g-4 align-items-start seo-layout market-movers-page">
      <div className="col-xl-9">
        {children}
        <div className="mt-4">
          <HomeAdBanner format="leaderboard" />
        </div>
        <MarketMoverContent content={content} />
      </div>
      <StickySidebar as="aside" className="col-12 col-xl-3">
        <ScreenerSidebar />
        <div className="mt-3">
          <HomeAdBanner format="rectangle" />
        </div>
      </StickySidebar>
    </div>
  );
}
