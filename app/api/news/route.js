import { NextResponse } from "next/server";
import {
  NEWS_LIST_EMBED_FIELDS,
  WORDPRESS_EMBED_FIELDS,
  WORDPRESS_POST_CONTENT_FIELDS,
  WORDPRESS_POST_LIST_FIELDS,
  getWordPressCategoryId,
  getWordPressPostsPage,
  normalizeYoastSeo,
} from "../../../lib/services/news";
import { getCompanyMaster, getStockQuote } from "../../../lib/services/stocks";
import { getMostActive, normalizeMover } from "../../../lib/services/screeners";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const page = toBoundedInteger(searchParams.get("page"), 1, 1, 10000);
  const perPage = toBoundedInteger(searchParams.get("per_page"), 20, 1, 100);
  const categorySlug = searchParams.get("category")?.trim().toLowerCase();
  const includeContent = searchParams.get("include_content") === "1";
  const exclude = toBoundedInteger(searchParams.get("exclude"), 0, 0, Number.MAX_SAFE_INTEGER);
  const requestedSlug = getRequestedPostSlug(searchParams);

  try {
    const categoryId = categorySlug
      ? await getWordPressCategoryId(categorySlug, {
          revalidate,
        })
      : null;

    if (categorySlug && !categoryId) {
      return NextResponse.json({ data: [], meta: { page, perPage, total: 0, totalPages: 0 } }, { headers: cacheHeaders() });
    }

    const query = {
      page: String(page),
      per_page: String(perPage),
      orderby: "date",
      order: "desc",
      status: "publish",
      // Only the article stream (include_content=1) shows the author.
      _embed: includeContent ? WORDPRESS_EMBED_FIELDS : NEWS_LIST_EMBED_FIELDS,
      _fields: includeContent
        ? WORDPRESS_POST_CONTENT_FIELDS
        : WORDPRESS_POST_LIST_FIELDS,
    };
    const search = searchParams.get("search")?.trim();
    if (requestedSlug) query.slug = requestedSlug;
    if (search && !requestedSlug) query.search = search;
    if (categoryId) query.categories = String(categoryId);
    if (exclude) query.exclude = String(exclude);
    const { posts, total, totalPages } = await getWordPressPostsPage(query, {
      revalidate,
    });
    return NextResponse.json(
      {
        data: Array.isArray(posts)
          ? posts.map((post) => normalizePost(post, includeContent))
          : [],
        meta: {
          page,
          perPage,
          total,
          totalPages,
        }
      },
      { headers: cacheHeaders() }
    );
  } catch {
    return NextResponse.json({ data: [], meta: { page, perPage, total: 0, totalPages: 0 } }, { status: 503, headers: cacheHeaders() });
  }
}

function normalizePost(post, includeContent = false) {
  const terms = post?._embedded?.["wp:term"]?.flat() ?? [];
  const normalized = {
    id: post.id,
    slug: post.slug,
    title: stripHtml(post?.title?.rendered),
    excerpt: stripHtml(post?.excerpt?.rendered),
    date: post.date,
    modified: post.modified,
    image: post?._embedded?.["wp:featuredmedia"]?.[0]?.source_url ?? "",
    imageCaption: stripHtml(post?._embedded?.["wp:featuredmedia"]?.[0]?.caption?.rendered),
    author: post?._embedded?.author?.[0]?.name ?? post?.author_name ?? "",
    link: post.link,
    content: includeContent ? (post?.content?.rendered ?? "") : "",
    categories: terms.filter((term) => term?.taxonomy === "category").map((term) => ({ id: term.id, name: term.name, slug: term.slug })),
    seo: includeContent ? normalizeYoastSeo(post?.yoast_head_json) : null,
    pluginData: {
      yoast: includeContent ? (post?.yoast_head_json ?? null) : null,
    },
  };

  return normalized;
}

function getRequestedPostSlug(searchParams) {
  const value = [
    "slug",
    "url",
    "permalink",
    "post_url",
    "q",
  ].map((key) => searchParams.get(key)?.trim()).find(Boolean);

  return normalizeSlug(value);
}

function normalizeSlug(value = "") {
  const text = String(value).trim();

  try {
    const pathname = new URL(text).pathname;
    return normalizeSlug(pathname);
  } catch {}

  return String(value)
    .trim()
    .split("?")[0]
    .split("#")[0]
    .split("/")
    .filter(Boolean)
    .pop()
    ?.replace(/\.html?$/i, "")
    .toLowerCase() ?? "";
}

function stripHtml(value = "") {
  return decodeEntities(String(value).replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim());
}

function decodeEntities(value) {
  const named = {
    amp: "&", apos: "'", hellip: "…", ldquo: "“", lsquo: "‘",
    quot: '"', rdquo: "”", rsquo: "’", nbsp: " ", ndash: "–", mdash: "—",
  };

  return value.replace(/&(#x?[\da-f]+|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== "#") return named[code.toLowerCase()] ?? entity;
    const isHex = code[1]?.toLowerCase() === "x";
    const point = Number.parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
    return Number.isFinite(point) ? String.fromCodePoint(point) : entity;
  });
}

function toBoundedInteger(value, fallback, minimum, maximum) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isInteger(parsed) ? Math.min(Math.max(parsed, minimum), maximum) : fallback;
}

function cacheHeaders() {
  return {
    "Cache-Control": "no-store",
  };
}

/* ---------- Stocks named in a news article (news sidebar) ---------- */

// Longest text read from a request; enough for a full article
const MAX_TEXT_LENGTH = 100_000;

// POST /api/news { title, description } -> companies named by the article.
// { data: { source, stocks } }, source "title" or "description".
export async function POST(request) {
  let body = {};

  try {
    body = await request.json();
  } catch {
    // An empty or invalid body returns no related stocks.
  }

  try {
    const data = await getNewsRelatedStocks({
      title: String(body?.title ?? "").slice(0, 1000),
      description: String(body?.description ?? "").slice(0, MAX_TEXT_LENGTH),
    });

    return NextResponse.json(
      { data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { data: { source: "most-active", stocks: [] } },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

// Stocks named in a news article title or description.

const MAX_STOCKS = 5;
const QUOTE_TIMEOUT_MS = 5000;
// CompanyMaster is a 3.5 MB, uncached response, so the name index built from
// it is kept in memory and rebuilt twice a day.
const INDEX_TTL_MS = 12 * 60 * 60 * 1000;

// Legal suffixes dropped from company names: "Infosys Ltd" -> "Infosys"
const NAME_SUFFIX_PATTERN =
  /\s*\b(ltd|limited|pvt|private|corporation|corp|co|company|inc|plc)\b\.?\s*$/i;

// Short forms a headline uses for a word in the full company name
const WORD_SHORT_FORMS = [
  [/\bpharmaceuticals?\b/gi, "Pharma"],
  [/\bindustries\b/gi, "Inds"],
  [/\btechnologies\b/gi, "Tech"],
  [/\binternational\b/gi, "Intl"],
];

// Names news uses that CompanyMaster does not have: [alias, NSE symbol]
const POPULAR_ALIASES = [
  ["Zomato", "ETERNAL"],
  ["RIL", "RELIANCE"],
  ["SBI", "SBIN"],
  ["L&T", "LT"],
  ["M&M", "M&M"],
  ["HUL", "HINDUNILVR"],
  ["Airtel", "BHARTIARTL"],
  ["Kotak Bank", "KOTAKBANK"],
  ["Maruti", "MARUTI"],
  ["Sun Pharma", "SUNPHARMA"],
  ["Dr Reddy's", "DRREDDY"],
  ["Dr. Reddy's", "DRREDDY"],
  ["Dr Reddy’s", "DRREDDY"],
  ["Dr. Reddy’s", "DRREDDY"],
  ["LIC", "LICI"],
  ["IndiGo", "INDIGO"],
  ["Nykaa", "NYKAA"],
  ["Paytm", "PAYTM"],
  ["Vodafone Idea", "IDEA"],
  ["Bajaj Finserv", "BAJAJFINSV"],
  ["M&M Finance", "M&MFIN"],
];

// One-word names that are also everyday or market words. A headline using
// them almost never means the company.
const GENERIC_WORDS = new Set(
  [
    "india", "indian", "bharat", "market", "markets", "stock", "stocks",
    "share", "shares", "bank", "banks", "gold", "silver", "oil", "gas",
    "power", "energy", "finance", "capital", "global", "national", "united",
    "standard", "general", "super", "best", "first", "future", "new", "now",
    "eternal", "trent", "zen", "ideal", "prime", "star", "sun", "royal",
    "focus", "vision", "unity", "trust", "nifty", "sensex", "rbi", "sebi",
    "gdp", "ipo", "fii", "dii", "us", "uk", "china", "budget", "today",
    "global", "asian", "western", "eastern", "southern", "northern",
  ],
);

let indexCache = null; // { builtAt, entries }
let indexPromise = null;

/**
 * @param {{ title?: string, description?: string }} post
 * @returns {Promise<{ source: "title" | "description", stocks: object[] }>}
 */
async function getNewsRelatedStocks({ title = "", description = "" } = {}) {
  const index = await getCompanyIndex();

  let companies = findCompaniesInText(title, index);
  let source = "title";

  if (!companies.length) {
    companies = findCompaniesInText(description, index);
    source = "description";
  }

  if (companies.length) {
    const stocks = await withQuotes(companies.slice(0, MAX_STOCKS));
    return { source, stocks };
  }

  return { source, stocks: [] };
}

/**
 * Finds companies named in `text`. The longest name wins where names overlap,
 * so "Reliance Industries" is matched rather than any shorter alias inside it.
 * Results keep the order they first appear in the text.
 */
function findCompaniesInText(text, index) {
  const source = String(text || "");
  if (!source.trim() || !index?.length) return [];

  const taken = []; // [start, end) ranges already matched
  const found = new Map(); // coCode -> { company, position }

  for (const entry of index) {
    entry.pattern.lastIndex = 0;
    let match;

    while ((match = entry.pattern.exec(source))) {
      const start = match.index;
      const end = start + match[0].length;

      if (
        isCapitalised(match[0]) &&
        !taken.some(([s, e]) => start < e && end > s)
      ) {
        taken.push([start, end]);
        if (!found.has(entry.company.coCode)) {
          found.set(entry.company.coCode, { company: entry.company, position: start });
        }
      }
    }
  }

  return [...found.values()]
    .sort((a, b) => a.position - b.position || b.company.mcap - a.company.mcap)
    .map(({ company }) => company);
}

async function getCompanyIndex() {
  if (indexCache && Date.now() - indexCache.builtAt < INDEX_TTL_MS) {
    return indexCache.entries;
  }

  if (!indexPromise) {
    indexPromise = getCompanyMaster()
      .then((rows) => {
        const entries = buildCompanyIndex(rows);
        // An empty list means the upstream call failed: keep the old index
        if (entries.length) {
          indexCache = { builtAt: Date.now(), entries };
        }
        return entries.length ? entries : (indexCache?.entries ?? []);
      })
      .catch(() => indexCache?.entries ?? [])
      .finally(() => {
        indexPromise = null;
      });
  }

  return indexPromise;
}

function buildCompanyIndex(rows = []) {
  const companies = rows
    .filter((row) => row?.companyname && row?.nsesymbol && row?.categoryname !== "Fund")
    .map((row) => ({
      coCode: String(row.co_code),
      name: row.companyname,
      symbol: String(row.nsesymbol).trim(),
      bseCode: row.bsecode ? String(row.bsecode) : "",
      mcap: Number(row.mcap) || 0,
    }));

  // A two-word prefix such as "Tata Motors" is only an alias when it is not
  // also the start of another company's name.
  const prefixCounts = new Map();
  companies.forEach((company) => {
    const prefix = twoWordPrefix(cleanName(company.name));
    if (prefix) prefixCounts.set(prefix.toLowerCase(), (prefixCounts.get(prefix.toLowerCase()) ?? 0) + 1);
  });

  // An alias shared by two companies is dropped, except that the larger
  // company keeps a full name shared with a smaller one.
  const aliasOwners = new Map(); // lowercased alias -> { company, caseSensitive }
  const addAlias = (alias, company, caseSensitive = false) => {
    const key = alias.toLowerCase();
    const current = aliasOwners.get(key);
    if (!current || company.mcap > current.company.mcap) {
      aliasOwners.set(key, { alias, company, caseSensitive });
    }
  };

  companies.forEach((company) => {
    getNameAliases(company.name, prefixCounts).forEach((alias) => addAlias(alias, company));

    // Ticker symbols match only in capitals ("INFY", "HDFCBANK") and never
    // when they are an everyday word
    const symbol = company.symbol;
    if (
      /^[A-Z][A-Z0-9-]{2,}$/.test(symbol) &&
      !GENERIC_WORDS.has(symbol.toLowerCase())
    ) {
      addAlias(symbol, company, true);
    }
  });

  // Popular names are set last so they win over any shared alias
  const bySymbol = new Map(companies.map((company) => [company.symbol, company]));
  POPULAR_ALIASES.forEach(([alias, symbol]) => {
    const company = bySymbol.get(symbol);
    if (company) aliasOwners.set(alias.toLowerCase(), { alias, company, caseSensitive: true });
  });

  return [...aliasOwners.values()]
    .map(({ alias, company, caseSensitive }) => ({
      alias,
      company,
      pattern: new RegExp(
        `(?<![\\w&-])${escapeRegExp(alias).replace(/\s+/g, "\\s+")}(?![\\w&-])`,
        // One-word names, and names made only of everyday words ("Indian
        // Oil"), must match as written, so "titan" or "indian oil demand" in
        // a sentence does not count
        caseSensitive || !alias.includes(" ") || isAllGeneric(alias) ? "g" : "gi",
      ),
    }))
    .sort((a, b) => b.alias.length - a.alias.length);
}

function getNameAliases(name, prefixCounts) {
  const clean = cleanName(name);
  if (!clean) return [];

  const aliases = new Set([clean]);
  WORD_SHORT_FORMS.forEach(([pattern, shortForm]) => {
    const short = clean.replace(pattern, shortForm);
    if (short !== clean) aliases.add(short);
  });

  // "Sun Pharmaceutical Industries" -> also "Sun Pharma", "Sun Pharmaceutical"
  const withoutIndustries = clean.replace(/\s+industries$/i, "");
  if (withoutIndustries !== clean && withoutIndustries.includes(" ")) {
    aliases.add(withoutIndustries);
    WORD_SHORT_FORMS.forEach(([pattern, shortForm]) => {
      aliases.add(withoutIndustries.replace(pattern, shortForm));
    });
  }

  const prefix = twoWordPrefix(clean);
  if (prefix && prefixCounts.get(prefix.toLowerCase()) === 1) {
    aliases.add(prefix);
  }

  return [...aliases].filter((alias) => {
    if (alias.length < 3) return false;
    if (!alias.includes(" ")) {
      // One-word aliases: at least 4 letters, capitalised, not generic
      return alias.length >= 4 && /^[A-Z]/.test(alias) && !GENERIC_WORDS.has(alias.toLowerCase());
    }
    // Names of everyday words are kept but must be capitalised ("Indian Oil")
    return !isAllGeneric(alias) || /^[A-Z]/.test(alias);
  });
}

// News writes company names capitalised; "the central bank" is not Central
// Bank of India. Small joining words may stay lower case ("State Bank of India").
function isCapitalised(text) {
  return text
    .split(/\s+/)
    .every((word) => !/^[a-z]/.test(word) || /^(of|and|the|for|in|on|to)$/.test(word));
}

function isAllGeneric(alias) {
  return alias
    .split(/\s+/)
    .every((word) => GENERIC_WORDS.has(word.toLowerCase()));
}

function cleanName(name = "") {
  let clean = String(name)
    .replace(/\([^)]*\)/g, " ") // "(India)", "(The)"
    .replace(/\s+/g, " ")
    .trim();

  // "Foo Industries Ltd" -> "Foo Industries"; repeated for "Foo Co Ltd"
  for (let i = 0; i < 2; i += 1) clean = clean.replace(NAME_SUFFIX_PATTERN, "").trim();
  return clean.replace(/^the\s+/i, "");
}

function twoWordPrefix(clean) {
  const words = clean.split(" ");
  return words.length >= 3 ? words.slice(0, 2).join(" ") : "";
}

async function withQuotes(companies) {
  return Promise.all(
    companies.map(async (company) => {
      const quote = await getStockQuote(company.coCode, "nse", {
        timeoutMs: QUOTE_TIMEOUT_MS,
      }).catch(() => null);

      return {
        name: company.name,
        symbol: company.symbol,
        coCode: company.coCode,
        href: getSharePriceHref(company.symbol, company.bseCode),
        price: toNumber(quote?.Price),
        change: toNumber(quote?.PriceDiff),
        percent: toNumber(quote?.change),
      };
    }),
  );
}

async function getMostActiveStocks() {
  const rows = await getMostActive({
    limit: MAX_STOCKS,
    timeoutMs: QUOTE_TIMEOUT_MS,
  }).catch(() => []);

  return rows
    .map(normalizeMover)
    .filter(Boolean)
    .map((stock) => ({
      name: stock.name,
      symbol: stock.symbol,
      coCode: stock.coCode,
      href: getSharePriceHref(stock.symbol, ""),
      price: stock.price,
      change: stock.change,
      percent: stock.percent,
    }));
}

// CMOTS rejects "&" in a search path (see companies/company-row.jsx), so those
// symbols are linked by BSE code instead
function getSharePriceHref(symbol = "", bseCode = "") {
  const slug =
    symbol && !symbol.includes("&") ? symbol.trim().toLowerCase() : bseCode;
  return slug ? `/share-price/${slug}` : "/share-price";
}

function toNumber(value) {
  const number = Number(value);
  return value === null || value === undefined || Number.isNaN(number) ? null : number;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
