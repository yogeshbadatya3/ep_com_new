import { Suspense } from "react";
import Link from "next/link";
import { canViewAccess, getAccessLabel, getDemoViewer } from "../lib/access";
import { siteUrl } from "../lib/routes";
import { getBreadcrumbs, getRouteTables } from "../lib/page-data";
import { BootstrapPageShell } from "./bootstrap-page-shell";
import { NewsLanding } from "../app/(public)/news/news-landing";
import { getLatestNews } from "../lib/services/news";
import { MarketPulseCard } from "./common/market-pulse-card";
import { EP_ORIGIN } from "../lib/server-api-config";
import { fetchEpJson } from "../lib/services/clients/ep-origin-client";
import { PageHeader } from "./page-header";
import { StickySidebar } from "./common/sticky-sidebar";

export async function RouteContent({ route }) {
  if (route.group === "news" && (!route.dynamic || route.params?.category)) {
    const categorySlug = route.params?.category;
    const initialPosts = categorySlug
      ? await getLatestNews({ categorySlug, perPage: 10 })
      : [];

    const marketPulse = categorySlug ? (
      <Suspense fallback={<MarketPulseCard loading />}>
        <RouteMarketPulse />
      </Suspense>
    ) : null;

    return (
      <NewsLanding
        route={route}
        initialPosts={initialPosts}
        marketPulse={marketPulse}
      />
    );
  }

  const breadcrumbs = getBreadcrumbs(route.canonicalPath);
  const tables = getRouteTables(route);
  const viewer = getDemoViewer();
  const access = route.access ?? "public";
  const isListingPage = !route.dynamic && ["premium", "login"].includes(access);
  const canViewRoute = isListingPage || canViewAccess(access, viewer);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: route.title,
    description: route.metaDescription || route.description,
    url: `${siteUrl}${route.canonicalPath}`,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.label,
        item: `${siteUrl}${crumb.href === "/" ? "" : crumb.href}`
      }))
    },
    isPartOf: {
      "@type": "WebSite",
      name: "EquityPandit",
      url: siteUrl
    }
  };

  return (
    <main className="route-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />

      <BootstrapPageShell>
                <div className="row g-4 align-items-start">
                  <div className="col-lg-8">
                    <PageHeader
                      breadcrumbs={breadcrumbs}
                      eyebrow={getGroupLabel(route.group)}
                      title={route.title}
                      description={route.description}
                      badge={
                        <span className={`access-badge access-${access}`}>
                          {getAccessLabel(access)}
                        </span>
                      }
                    />
                  </div>

                  <StickySidebar as="aside" className="col-lg-4">
                    <div className="card dashboard-card">
                      <div className="card-body">
                        <h2 className="section-title mb-3">Page Tools</h2>
                        <div className="list-group list-group-flush compact-tools">
                          <Link className="list-group-item px-0" href="/screener">
                            Stock Screener
                            <span>Find stocks by price, trend and activity.</span>
                          </Link>
                          <Link className="list-group-item px-0" href="/fii-dii-data">
                            FII / DII Data
                            <span>Track institutional buying and selling flows.</span>
                          </Link>
                          <Link className="list-group-item px-0" href="/market-today">
                            Market Today
                            <span>Review index movement and market breadth.</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </StickySidebar>
                </div>

                {!canViewRoute ? <LockedPage route={route} access={access} /> : null}

                {canViewRoute ? (
                  <>
                    {isListingPage ? <DetailNavigation route={route} access={access} /> : null}

                    {access === "public" ? <GatedRouteSections /> : null}

                    {tables.map((table) => (
                      <div className="section route-section" key={table.title}>
                        <h2 className="section-title">{table.title}</h2>
                        <div className="overflow-x-auto">
                          <table className="table table-hover align-middle market-table mb-0">
                            <caption>{table.title} for {route.title}</caption>
                            <thead>
                              <tr>
                                {table.columns.map((column) => (
                                  <th key={column} scope="col">{column}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {table.rows.map((row) => (
                                <tr key={row.join("-")}>
                                  {row.map((cell, cellIndex) => (
                                    cellIndex === 0 ? (
                                      <th
                                        key={`${table.title}-${row.join("-")}-${cellIndex}`}
                                        scope="row"
                                      >
                                        {cell}
                                      </th>
                                    ) : (
                                      <td key={`${table.title}-${row.join("-")}-${cellIndex}`}>
                                        {cell}
                                      </td>
                                    )
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </>
                ) : null}
      </BootstrapPageShell>
    </main>
  );
}

async function RouteMarketPulse() {
  const path = EP_ORIGIN.endsWith("/v1")
    ? "users/market-pulse"
    : "v1/users/market-pulse";
  const payload = await fetchEpJson(path, { timeoutMs: 5000 });
  const data = payload?.status && payload.data?.trend ? payload.data : null;

  return <MarketPulseCard data={data} />;
}

function DetailNavigation({ route, access }) {
  const items = getDetailItems(route);

  return (
    <div className="section route-section">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h2 className="section-title mb-0">Details</h2>
        <span className={`access-badge access-${access}`}>{getAccessLabel(access)}</span>
      </div>
      <div className="row g-3">
        {items.map((item) => (
          <div className="col-md-4" key={item.href}>
            <Link className="card detail-link-card h-100" href={item.href}>
              <div className="card-body">
                <strong>{item.title}</strong>
                <p>{item.description}</p>
                <span>Open details</span>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

function getDetailItems(route) {
  if (route.canonicalPath === "/weekly-outlook") {
    return [
      {
        title: "State Bank Of India Weekly Outlook",
        description: "Live weekly trend, pivot support, resistance and previous-week performance.",
        href: "/weekly-outlook/sbin"
      },
      {
        title: "Reliance Industries Weekly Outlook",
        description: "Technical trend, support, resistance and weekly trade context.",
        href: "/weekly-outlook/reliance-industries"
      },
      {
        title: "Tata Motors Weekly Outlook",
        description: "Momentum view, important levels and stock-specific setup.",
        href: "/weekly-outlook/tata-motors"
      },
    ];
  }

  if (route.canonicalPath === "/prediction") {
    return [
      {
        title: "Nifty 50 Prediction",
        description: "Index trend, support, resistance and market bias.",
        href: "/prediction/nifty-50"
      },
      {
        title: "Bank Nifty Prediction",
        description: "Banking index levels, momentum and intraday outlook.",
        href: "/prediction/banknifty"
      },
      {
        title: "Sensex Prediction",
        description: "Benchmark index view with key price zones.",
        href: "/prediction/sensex"
      }
    ];
  }

  if (route.canonicalPath === "/ask-the-analyst") {
    return [
      {
        title: "Ask About A Stock",
        description: "Submit a stock-specific question for analyst review.",
        href: "/ask-the-analyst/stocks"
      },
      {
        title: "Ask About An Index",
        description: "Get Nifty, Bank Nifty or Sensex market context.",
        href: "/ask-the-analyst/indices"
      },
      {
        title: "Ask About Portfolio",
        description: "Review portfolio allocation and risk questions.",
        href: "/ask-the-analyst/portfolio"
      }
    ];
  }

  return [
    {
      title: route.title,
      description: route.description,
      href: route.canonicalPath
    }
  ];
}

function LockedPage({ route, access }) {
  const isPremium = access === "premium";

  return (
    <div className="section route-section">
      <div className="login-required mt-4 p-4">
        <p className="eyebrow">{isPremium ? "Premium required" : "Login required"}</p>
        <h2 className="mb-2">{route.title} is locked</h2>
        <p className="mb-3">
          {isPremium
            ? "Login with an active premium subscription to view this page."
            : "Login to view this account-only page."}
        </p>
        <Link className="btn btn-success fw-bold" href="/login">
          {isPremium ? "Unlock Premium" : "Login to Continue"}
        </Link>
      </div>
    </div>
  );
}

function GatedRouteSections() {
  return (
    <div className="section route-section">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h2 className="section-title mb-0">Member Sections</h2>
        <span className="badge text-bg-dark">Locked preview</span>
      </div>
      <div className="row g-3">
        <div className="col-md-6">
          <LockedSection
            title="Login Section"
            text="Personal watchlist, saved filters and account-specific alerts show here after login."
            action="Login to unlock"
          />
        </div>
        <div className="col-md-6">
          <LockedSection
            title="Premium Section"
            text="Premium research, trade plans and deeper market commentary show here for subscribers."
            action="Upgrade to premium"
          />
        </div>
      </div>
    </div>
  );
}

function LockedSection({ title, text, action }) {
  return (
    <article className="card locked-section h-100">
      <div className="card-body">
        <p className="eyebrow">Unlock</p>
        <h3>{title}</h3>
        <p>{text}</p>
        <Link className="btn btn-outline-success btn-sm fw-bold" href="/login">
          {action}
        </Link>
      </div>
    </article>
  );
}

function getGroupLabel(group) {
  const labels = {
    home: "Market Dashboard",
    market: "Market",
    prediction: "Prediction",
    corporate: "Corporate",
    ipo: "IPO",
    stock: "Stocks",
    indices: "Indices",
    news: "News",
    options: "Options",
    screener: "Screener",
    scans: "Scans",
    user: "Account"
  };

  return labels[group];
}
