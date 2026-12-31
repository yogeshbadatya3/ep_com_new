"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ChevronDown, RefreshCw, Share2, TrendingDown, TrendingUp } from "lucide-react";
import { StickySidebar } from "../../../../components/common/sticky-sidebar";
import { HomeAdBanner } from "../../../../components/home-ad-banner";
import { getIndexMovers, stockPoints } from "../../../../lib/page-data/index-movers.mjs";
import styles from "./movers.module.css";

const formatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function format(value, signed = false, suffix = "") {
  if (!Number.isFinite(value)) return "—";
  return (signed && value > 0 ? "+" : "") + formatter.format(value) + suffix;
}

function tone(value) {
  return value > 0 ? styles.up : value < 0 ? styles.down : styles.muted;
}

function updatedAt(value) {
  if (!value) return null;
  const date = new Date(value.replace(" ", "T") + "+05:30");
  if (!Number.isFinite(date.getTime())) return null;
  return date.toLocaleString("en-IN", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function PageActions({ index }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) startTransition(() => router.refresh());
    }, 60000);
    return () => clearInterval(timer);
  }, [router]);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Link copied");
      }
    } catch (error) {
      if (error.name !== "AbortError") setMessage("Unable to share");
    }
  }

  const time = updatedAt(index.updatedAt);
  return (
    <header className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <div>
        <h1 className="fs-3 fw-bold lh-sm mb-1">What’s moving {index.name} today?</h1>
        <div className={styles.muted}>
          {time && <>Index updated {time} IST · </>}
          <Link href={index.indexPath}>View index chart</Link>
        </div>
      </div>
      <div className="d-flex align-items-center gap-2">
        <span role="status">{message}</span>
        <button type="button" className="btn btn-outline-primary btn-sm" disabled={pending}
          aria-label="Refresh market data" onClick={() => startTransition(() => router.refresh())}>
          <RefreshCw size={16} aria-hidden="true" />
        </button>
        <button type="button" className="btn btn-outline-primary btn-sm" onClick={share}>
          <Share2 size={15} aria-hidden="true" /> Share
        </button>
      </div>
    </header>
  );
}

function IndexLinks({ quotes, path }) {
  return (
    <nav className={styles.quotes} aria-label="Index company lists">
      {quotes.map(({ path: href, name, last, change, percent }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          <strong>{name}</strong>
          <span className={styles.level}>{format(last)}</span>
          <span className={`${styles.change} ${tone(change)}`}>
            {format(change, true)} <span>({format(percent, true, "%")})</span>
          </span>
        </Link>
      ))}
    </nav>
  );
}

function StockLink({ stock }) {
  // CompanySearch rejects symbols containing "&" (e.g. M&M) but accepts BSE codes.
  const slug = /^[a-z0-9-]+$/i.test(stock.symbol) ? stock.symbol.toLowerCase() : stock.bseCode;
  if (!slug) return stock.name;
  return <Link href={`/share-price/${slug}`} prefetch={false}>{stock.name}</Link>;
}

function Summary({ data, total, index }) {
  const direction = index.change > 0 ? "up" : index.change < 0 ? "down" : "flat";
  return (
    <div className={styles.summary}>
      {[
        ["Points added", data.added, data.rising.length, "rising", styles.up],
        ["Points taken away", data.removed, data.falling.length, "falling", styles.down],
      ].map(([title, points, count, movement, color]) => (
        <div className={color} key={title}>
          <span>{title}</span>
          <strong>{format(points, true)}</strong>
          <span className={styles.muted}>
            {points == null ? "Points unavailable" : `by ${count} ${count === 1 ? "stock" : "stocks"} ${movement}`}
          </span>
        </div>
      ))}
      <div>
        <span>Net move</span>
        <strong className={tone(data.net)}>{format(data.net, true)}</strong>
        <span className={styles.muted}>
          {data.covered < total || !Number.isFinite(index.change)
            ? `Based on ${data.covered} of ${total} stocks`
            : `${index.name} ${direction} ${format(Math.abs(index.change))} pts`}
        </span>
      </div>
    </div>
  );
}

function TopContributors({ data }) {
  const maxImpact = Math.max(data.rising[0]?.points ?? 0, Math.abs(data.falling[0]?.points ?? 0));
  return (
    <div className={`${styles.panel} ${styles.rankings}`}>
      {[
        ["Top 3 Lift", data.rising, TrendingUp, styles.up],
        ["Top 3 Drag", data.falling, TrendingDown, styles.down],
      ].map(([title, rows, Icon, color]) => (
        <section key={title}>
          <h2 className="d-flex align-items-center gap-2 fs-6 fw-semibold mb-0">
            <Icon className={color} size={19} aria-hidden="true" />{title}
          </h2>
          {rows.length ? (
            <ol className={styles.leaders} aria-label={title}>
              {rows.slice(0, 3).map((stock) => (
                <li key={stock.id}>
                  <div>
                    <span><StockLink stock={stock} /></span>
                    <span className={`${styles.impactBar} ${color}`} aria-hidden="true">
                      <span style={{ width: `${Math.abs(stock.points) / maxImpact * 100}%` }} />
                    </span>
                    <span className={`fw-semibold text-nowrap ${color}`}>{format(stock.points, true, " pts")}</span>
                  </div>
                </li>
              ))}
            </ol>
          ) : <p className={`p-3 mb-0 ${styles.muted}`}>No contributors</p>}
        </section>
      ))}
    </div>
  );
}

function StockTable({ title, rows, index, total, sort, active, tabbed, panelId }) {
  const [expanded, setExpanded] = useState(null);
  const sorted = sort === "points" ? rows : [...rows].sort((a, b) =>
    Math.abs(b[sort] ?? 0) - Math.abs(a[sort] ?? 0),
  );

  return (
    <section className={styles.panel} id={panelId} data-active={active}>
      <h3 className={`${tabbed ? "d-none d-xl-flex" : "d-flex"} justify-content-between fs-6 px-3 py-2 mb-0 ${tone(total)}`}>
        <span>{title} ({rows.length})</span>
        {total != null && <span>{format(total, true, " pts")}</span>}
      </h3>
      {rows.length ? (
        <table className={styles.table} aria-label={title}>
          <thead>
            <tr>
              <th scope="col">Stock</th>
              <th scope="col">Price (₹)<br />Change</th>
              <th scope="col">Points</th>
              <th scope="col">Weight</th>
            </tr>
          </thead>
          {sorted.map((stock) => {
            const open = expanded === stock.id;
            const impact = stockPoints(index.last, stock.weightage, 1);
            return (
              <tbody key={stock.id}>
                <tr>
                  <th scope="row">
                    <button type="button" className={styles.stock} aria-expanded={open}
                      onClick={() => setExpanded(open ? null : stock.id)}>
                      <span>{stock.name}<small className={styles.muted}>{stock.symbol}</small></span>
                      <ChevronDown size={14} aria-hidden="true" />
                    </button>
                  </th>
                  <td>
                    {format(stock.price)}
                    <small className={tone(stock.percent)}>{format(stock.percent, true, "%")}</small>
                  </td>
                  <td className={`fw-bold ${tone(stock.points)}`}>{format(stock.points, true)}</td>
                  <td>{format(stock.weightage, false, "%")}</td>
                </tr>
                {open && (
                  <tr>
                    <td colSpan={4} className={styles.detail}>
                      <StockLink stock={stock} /> · {stock.sector || "Unclassified"}
                      {stock.points != null && (
                        <div className="my-1">
                          {format(index.last)} × ({format(stock.weightage)} ÷ 100) × ({format(stock.percent)} ÷ 100)
                          {" ≈ "}<strong className={tone(stock.points)}>{format(stock.points, true, " pts")}</strong>
                        </div>
                      )}
                      {impact != null && (
                        <div>A 1% move in this stock changes {index.name} by about {format(impact)} points.</div>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            );
          })}
        </table>
      ) : <p className="p-3 mb-0">No stocks in this group.</p>}
    </section>
  );
}

function IndexBreakdown({ index, data, total }) {
  const [sectors, setSectors] = useState(false);
  const [sort, setSort] = useState("points");

  return (
    <div className={styles.breakdown}>
      <StickySidebar
        className={`sticky-lg-top ${styles.overview} ${sectors ? "d-none d-lg-grid" : ""}`}
        gap={12}
      >
        <Summary data={data} total={total} index={index} />
        <TopContributors data={data} />
      </StickySidebar>
      <StickySidebar
        className={`${styles.toolbar} sticky-top d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom`}
        gap={0}
      >
        <div className="nav nav-underline" role="group" aria-label="View by">
          {[`Stocks (${total})`, `Sectors (${data.sectors.length})`].map((label, i) => (
            <button key={i} type="button" aria-pressed={sectors === Boolean(i)}
              className={`nav-link ${sectors === Boolean(i) ? "active text-primary" : styles.muted}`}
              onClick={() => setSectors(Boolean(i))}>
              {label}
            </button>
          ))}
        </div>
        {!sectors && (
          <label className="d-flex align-items-center gap-2 text-nowrap mb-1">
            <span className="d-none d-sm-inline">Sort by</span>
            <select className="form-select form-select-sm w-auto" value={sort}
              aria-label="Sort stocks by" onChange={(event) => setSort(event.target.value)}>
              <option value="points">Points</option>
              <option value="percent">Daily change %</option>
              <option value="weightage">Weightage</option>
            </select>
          </label>
        )}
      </StickySidebar>
      <div>
        {sectors ? <SectorBreakdown sectors={data.sectors} /> : (
          <StockContributions index={index} data={data} sort={sort} />
        )}
      </div>
    </div>
  );
}

function StockContributions({ index, data, sort }) {
  const [selected, setSelected] = useState(null);
  const groups = [];
  if (data.covered > 0) {
    groups.push(
      { id: "rising", title: "Pushed up", rows: data.rising, total: data.added },
      { id: "falling", title: "Pulled down", rows: data.falling, total: data.removed },
    );
  }
  if (data.other.length) {
    groups.push({ id: "other", title: "Zero or unavailable impact", rows: data.other });
  }
  const active = groups.find((group) => group.id === selected) ?? groups.find((group) => group.rows.length);
  const tabbed = groups.length > 1;

  return (
    <>
      {tabbed && (
        <div className={styles.stockTabs} role="group" aria-label="Stock contribution groups">
          {groups.map((group) => (
            <button key={group.id} type="button" className={tone(group.total)}
              aria-pressed={group === active} aria-controls={`stocks-${group.id}`}
              onClick={() => setSelected(group.id)}>
              <span>{group.id === "other" ? "Other" : group.title} ({group.rows.length})</span>
              <strong>{group.id === "other" ? "Zero or N/A" : format(group.total, true, " pts")}</strong>
            </button>
          ))}
        </div>
      )}
      <div className={styles.columns}>
        {groups.map((group) => (
          <StockTable key={group.id} {...group} index={index} sort={sort}
            panelId={`stocks-${group.id}`} active={group === active} tabbed={tabbed} />
        ))}
      </div>
    </>
  );
}

function SectorBreakdown({ sectors }) {
  const [expanded, setExpanded] = useState(() => new Set());
  const allOpen = sectors.every(({ name }) => expanded.has(name));
  const max = Math.max(...sectors.map((sector) => Math.abs(sector.percent)), 0.01);

  function toggleSector(name, open) {
    setExpanded((current) => {
      if (current.has(name) === open) return current;
      const next = new Set(current);
      if (open) next.add(name);
      else next.delete(name);
      return next;
    });
  }

  return (
    <>
      <h2 className="fs-5 fw-bold">Sector performance</h2>
      <p className={styles.muted}>
        Daily change is the average change of stocks in each sector. Stocks without a reported change are excluded.
      </p>
      <div className={styles.panel}>
        <div className={styles.sector}>
          <span className="d-flex align-items-center flex-wrap gap-2">
            Sector
            <button
              type="button"
              className="btn btn-link btn-sm p-0 border-0 fw-semibold text-decoration-underline"
              aria-expanded={allOpen}
              onClick={() => setExpanded(new Set(allOpen ? [] : sectors.map(({ name }) => name)))}
            >
              {allOpen ? "Collapse All" : "View All"}
            </button>
          </span>
          <span>Stocks used</span><span>Avg. change</span>
        </div>
        {sectors.map(({ name, rows, count, percent }) => (
          <details key={name} open={expanded.has(name)}
            onToggle={(event) => toggleSector(name, event.currentTarget.open)}>
            <summary className={styles.sector}>
              <span><ChevronDown size={16} aria-hidden="true" /> {name}</span>
              <span>{count} / {rows.length}</span>
              <span className={tone(percent)}>
                <span className={styles.track} aria-hidden="true">
                  <span style={{ width: `${Math.abs(percent) * 50 / max}%`,
                    [percent < 0 ? "right" : "left"]: "50%" }} />
                </span>
                {format(percent, true, "%")}
              </span>
            </summary>
            <ul className={styles.members}>
              {rows.map((stock) => (
                <li className={`${styles.member} ${tone(stock.change ?? stock.percent)}`} key={stock.id}>
                  <span className={styles.memberName}><StockLink stock={stock} /></span>
                  <strong>{stock.price == null ? "—" : `₹${format(stock.price)}`}</strong>
                  <span>
                    {stock.change != null && format(stock.change, true)}
                    {stock.change != null && stock.percent != null && " "}
                    {stock.change == null
                      ? format(stock.percent, true, "%")
                      : stock.percent != null && `(${format(stock.percent, true, "%")})`}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </>
  );
}

export default function IndexMovers({ quotes, path, stocks }) {
  const index = quotes.find((item) => item.path === path);
  const data = getIndexMovers(index.last, stocks);
  return (
    <div className={styles.movers}>
      <PageActions index={index} />
      <HomeAdBanner format="leaderboard" placement="header" />
      <IndexLinks quotes={quotes} path={path} />
      {!stocks.length ? (
        <p role="status" className="my-4">Company data is unavailable. Please refresh to try again.</p>
      ) : (
        <>
          <IndexBreakdown index={index} data={data} total={stocks.length} />
          <div className="mt-4">
            <HomeAdBanner format="billboard" placement="footer" />
          </div>
        </>
      )}
    </div>
  );
}
