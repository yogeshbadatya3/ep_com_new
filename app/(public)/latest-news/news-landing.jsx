"use client";

import Image from "next/image";
import { Fragment, Suspense, use, useEffect, useRef, useState } from "react";
import { LayoutLink as NextLink } from "../../../components/layout-link";
import {
  isNewsPhotoOptimizable,
  newsHeroImageProps,
} from "../../../lib/page-data/home-hero.mjs";
import {
  categoryImageProps,
  categoryPageSize as PER_PAGE,
} from "../../../lib/page-data/news-list.mjs";
import { newsCategories, siteUrl, titleFromSlug } from "../../../lib/routes";
import { useFastInitialData } from "../../../lib/use-fast-initial-data";
import { BootstrapPageShell } from "../../../components/bootstrap-page-shell";
import { HomeAdBanner } from "../../../components/home-ad-banner";
import { Breadcrumbs } from "../../../components/breadcrumbs";
import InfoPopover from "../../../components/InfoPopover";
import DhanScanxActions from "../../../components/DhanScanxActions";

const SECTION_PER_PAGE = 4; // 1 featured/list item + 4 grid items per section
const STRIP_PER_PAGE = 4;
const NEWS_FETCH_TIMEOUT_MS = 8000;
const CATEGORY_BANNERS_AFTER = { 3: "leaderboard", 7: "wide" };
const NEWS_IMAGE_FALLBACK = "/images/home/services/EP.jpg";

// Order + layout used for the homepage category sections, matching the design.
// layout: "grid"    -> N equal image cards in a row
//         "split"    -> narrow list (3 items) + 2 large image cards
//         "featured" -> 1 text-only headline + 4 small image cards
const HOME_SECTIONS = [
  { slug: "india", layout: "grid", bannerBefore: "leaderboard" },
  { slug: "world", layout: "split" },
  { slug: "business", layout: "featured", bannerBefore: "billboard" },
  { slug: "economy", layout: "grid" },
  { slug: "technology", layout: "split", bannerBefore: "leaderboard" },
  { slug: "startups", layout: "featured" },
];

const NEWS_CATEGORIES = [
  { name: "India", slug: "india" },
  { name: "World", slug: "world" },
  { name: "Business", slug: "business" },
  { name: "Economy", slug: "economy" },
  { name: "Technology", slug: "technology" },
  { name: "Startup", slug: "startups" },
  { name: "Markets", slug: "markets" },
];

function Link({ className = "", ...props }) {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <NextLink
      {...props}
      className={`${className}${isPressed ? " opacity-75" : ""}`}
      onPointerDown={() => setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      onPointerLeave={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
    />
  );
}

function NewsCategoryTabs({ activeTab }) {
  return (
    <nav
      className="nav d-flex flex-nowrap gap-4 w-100 overflow-x-auto overflow-y-hidden rounded-top hide-scrollbar"
      role="tablist"
      aria-label="News categories"
    >
      {NEWS_CATEGORIES.map((category) => {
        const isActive = activeTab === category.slug;

        return (
          <Link
            key={category.slug}
            href={`/latest-news/${category.slug}`}
            prefetch={false}
            className={`nav-link flex-shrink-0 text-center text-nowrap rounded-0 px-0 py-2 bg-transparent fs-6 ${
              isActive
                ? "active text-body-emphasis border-0 border-bottom border-secondary border-2 fw-semibold"
                : "text-body-emphasis fw-normal"
            }`}
            aria-current={isActive ? "page" : undefined}
          >
            {category.name}
          </Link>
        );
      })}
    </nav>
  );
}

const newsDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function mapPost(post) {
  return [
    post.categorySlug ?? post.categories?.[0]?.slug ?? "news",
    post.title,
    newsDate.format(new Date(post.date)),
    post.image || "/images/home/services/EP.jpg",
    post.slug ?? "",
    post.date,
    post.excerpt ?? "",
    post.id ?? "",
  ];
}

async function fetchNewsJson(
  params,
  { signal, timeoutMs = NEWS_FETCH_TIMEOUT_MS } = {},
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  let externalAbort = false;

  function abortFromParent() {
    externalAbort = true;
    controller.abort();
  }

  if (signal?.aborted) {
    externalAbort = true;
    controller.abort();
  } else {
    signal?.addEventListener("abort", abortFromParent, { once: true });
  }

  try {
    const response = await fetch(`/api/news?${params}`, {
      signal: controller.signal,
    });

    if (!response.ok) {
      return { data: [], meta: null };
    }

    return await response.json().catch(() => ({ data: [], meta: null }));
  } catch (error) {
    if (externalAbort || signal?.aborted) {
      throw error;
    }

    return { data: [], meta: null };
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortFromParent);
  }
}

function relativeTime(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/* ---------- Helper to trim excerpt text to a max length ---------- */
function truncateExcerpt(excerpt, maxLength = 90) {
  if (!excerpt) return "";
  return excerpt.length > maxLength
    ? `${excerpt.slice(0, maxLength).trim()}…`
    : excerpt;
}

/* ---------- Small red category tag used across cards ---------- */
function CategoryTag({ category }) {
  return (
    <span className="text-uppercase small fw-bold text-danger d-block mb-1">
      {titleFromSlug(category)}
    </span>
  );
}

/* ---------- Section header linking to its category page ---------- */
function SectionHeader({ title, href }) {
  const categoryName = title.replace(/\s*news\s*$/i, "");

  return (
    <h2 className="fs-4 fw-bold mb-2 pb-1 title-link">
      <Link
        href={href}
        title={`${categoryName} news`}
        className="text-reset text-decoration-none"
      >
        {categoryName}
        <i className="fa-solid fa-chevron-right text-muted fa-xs"></i>
      </Link>
    </h2>
  );
}

// Preserve direct URLs for other publishers and retry the original image
// if the optimizer cannot serve a WordPress photo.
function NewsPhoto({ src, alt, className = "", ...props }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const [useFallback, setUseFallback] = useState(false);
  const [fit, setFit] = useState("contain");
  useEffect(() => {
    setFailedSrc(null);
    setUseFallback(false);
  }, [src]);
  const optimize = !useFallback && failedSrc !== src && isNewsPhotoOptimizable(src);
  const fitClassName = className.match(/\bobject-fit-(?:cover|contain)\b/)
    ? className.replace(/\bobject-fit-(?:cover|contain)\b/, `object-fit-${fit}`)
    : `${className} object-fit-${fit}`;
  return (
    <Image
      {...props}
      src={useFallback ? NEWS_IMAGE_FALLBACK : src}
      alt={alt}
      className={fitClassName}
      unoptimized={!optimize}
      onLoad={(event) => {
        const image = event.currentTarget;
        setFit(image.naturalWidth / image.naturalHeight <= 1.3 ? "contain" : "cover");
      }}
      onError={() => {
        if (optimize) setFailedSrc(src);
        else if (!useFallback) setUseFallback(true);
      }}
    />
  );
}

/* ---------- Featured / Hero card ---------- */
function FeaturedStory({ story }) {
  if (!story) return null;
  const [category, title, date, image, slug, rawDate, excerpt] = story;

  const storyHref = `/latest-news/${category}/${slug}`;

  return (
    <div className="mb-0 mb-md-4">
      <Link
        href={storyHref}
        className="d-md-none row g-2 align-items-center py-2 text-reset text-decoration-none overflow-hidden bg-white"
      >
        <div className="col-4">
          <div className="ratio ratio-16x9 overflow-hidden rounded-2 bg-body-tertiary">
            <NewsPhoto
              src={image}
              alt={title}
              {...newsHeroImageProps}
              loading="eager"
              fetchPriority="high"
              className="w-100 h-100 object-fit-cover"
            />
          </div>
        </div>
        <div className="col">
          <h2 className="fs-6 fw-semibold mb-0 lh-sm title-link">{title}</h2>
        </div>
      </Link>
      <Link
        href={storyHref}
        className="d-none d-md-block text-reset text-decoration-none border overflow-hidden bg-white"
      >
        <div className="row g-0">
          <div className="col-md-5">
            <div className="ratio ratio-16x9">
              <NewsPhoto
                src={image}
                alt={title}
                {...newsHeroImageProps}
                loading="eager"
                fetchPriority="high"
                className="w-100 h-100 object-fit-cover border rounded-3"
              />
            </div>
          </div>
          <div className="col-md-7 p-3 p-md-4 d-flex flex-column justify-content-center">
            <span className="text-uppercase small fw-bold text-danger mb-2">
              {titleFromSlug(category)}
            </span>
            <h2 className="fs-4 fw-bold mb-2 lh-sm title-link">{title}</h2>
            <p className="text-body-secondary mb-2">
              {excerpt
                ? truncateExcerpt(excerpt, 400)
                : "Get the latest development, context and market-relevant details from this story…"}
            </p>
            <p className="d-flex align-items-center gap-1 text-muted mb-0">
              <small>
                <i className="fa-regular fa-clock" aria-hidden="true" />{" "}
                <span suppressHydrationWarning>
                  {relativeTime(rawDate) || date}
                </span>
              </small>
            </p>
          </div>
        </div>
      </Link>
    </div>
  );
}

/* ---------- Latest 4-up grid with a "Load more" button that appends more items ---------- */
function LatestNewsStrip({ stories, hasMore, isLoadingMore, onLoadMore }) {
  if (!stories?.length) return null;

  return (
    <div className="mb-4">
      <div className="d-md-none">
        {stories.map((story, idx) => {
          const [category, title, , image, slug] = story;
          return (
            <Link
              key={`${slug}-${idx}-mobile`}
              href={`/latest-news/${category}/${slug}`}
              className={`row g-2 align-items-center py-2 text-reset text-decoration-none${
                idx === stories.length - 1 ? "" : " border-bottom"
              }`}
            >
              <div className="col-4">
                <div className="ratio ratio-16x9 overflow-hidden rounded-2 bg-body-tertiary">
                  <NewsPhoto
                    src={image}
                    alt={title}
                    width={320}
                    height={180}
                    sizes="33vw"
                    loading="lazy"
                    className="w-100 h-100 object-fit-cover"
                  />
                </div>
              </div>
              <div className="col">
                <p className="small fw-semibold lh-sm mb-0 title-link">
                  {title}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="d-none d-md-block">
        <div className="row row-cols-2 row-cols-md-4 g-4">
          {stories.map((story, idx) => {
            const [category, title, , image, slug] = story;
            return (
              <div className="col" key={`${slug}-${idx}`}>
                <Link
                  href={`/latest-news/${category}/${slug}`}
                  className="text-reset text-decoration-none d-block"
                >
                  <NewsPhoto
                    src={image}
                    alt={title}
                    width={480}
                    height={270}
                    sizes="(max-width: 767px) 50vw, 25vw"
                    loading="lazy"
                    className="w-100 mb-2 object-fit-cover border rounded-3"
                    style={{ height: 120 }}
                  />
                  <p className="small fw-semibold lh-sm mb-0 title-link">
                    {title}
                  </p>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {hasMore ? (
        <div className="d-flex justify-content-center mt-4">
          <button
            type="button"
            className="btn btn-sm btn-outline-primary btn-sm text-uppercase px-5 py-2 fw-semibold d-inline-flex align-items-center gap-1"
            onClick={onLoadMore}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? "Loading…" : "Load more posts"}
            <i className="fa-solid fa-arrows-rotate ms-2"></i>
          </button>
        </div>
      ) : null}
    </div>
  );
}

function CategoryNewsList({
  category,
  stories,
  isLoading,
  hasMore,
  isLoadingMore,
  onLoadMore,
}) {
  const showBanners = newsCategories.includes(category);

  return (
    <>
      <div
        className="col-md-9"
        aria-label={`${titleFromSlug(category)} news articles`}
      >
        {isLoading ? (
          <p className="text-muted py-5 text-center">Loading latest news…</p>
        ) : null}

        {!isLoading && !stories.length ? (
          <div className="border rounded bg-body-tertiary text-muted text-center p-5 mt-4">
            No {titleFromSlug(category)} news is available right now.
          </div>
        ) : null}

        {!isLoading &&
          stories.map((story, index) => {
            const [
              storyCategory,
              storyTitle,
              ,
              image,
              slug,
              rawDate,
              excerpt,
              postId,
            ] = story;

            const banner = showBanners && CATEGORY_BANNERS_AFTER[index + 1];

            return (
              <Fragment key={postId || `${slug}-${storyCategory}-${rawDate}`}>
                <article className="py-3 border-top">
                  <Link
                    href={`/latest-news/${storyCategory || category}/${slug}`}
                    className="d-block text-decoration-none"
                    aria-label={storyTitle}
                  >
                    <div className="row g-3">
                      <div className="col-4 col-xl-3">
                        <div className="ratio ratio-16x9 overflow-hidden bg-body-tertiary">
                          <NewsPhoto
                            src={image}
                            alt={storyTitle}
                            {...categoryImageProps}
                            className="w-100 h-100 object-fit-cover border rounded-3"
                            loading={index === 0 ? "eager" : "lazy"}
                            fetchPriority={index === 0 ? "high" : "auto"}
                          />
                        </div>
                      </div>

                      <div className="col-8 col-xl-9">
                        <h2 className="fs-5 fw-bold lh-sm my-1 text-body-emphasis title-link d-none d-md-block">
                          {storyTitle}
                        </h2>
                        <h2 className="fs-6 lh-sm fw-bold my-1 text-body-emphasis title-link d-block d-md-none">
                          {storyTitle}
                        </h2>
                        {excerpt ? (
                          <p className="d-none d-sm-block text-body-secondary">
                            {truncateExcerpt(excerpt, 180)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                </article>
                {banner && (
                  <div className="mb-3">
                    <HomeAdBanner format={banner} />
                  </div>
                )}
              </Fragment>
            );
          })}

        {!isLoading && hasMore ? (
          <div className="text-center pt-4">
            <button
              type="button"
              className="btn btn-sm btn-outline-primary px-5 py-2 mb-4 fw-semibold text-uppercase"
              onClick={onLoadMore}
              disabled={isLoadingMore}
            >
              {isLoadingMore ? "Loading…" : "Load more posts"}
              <i className="fa-solid fa-arrows-rotate ms-2"></i>
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}

function formatCategoryDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

/* ---------- Sidebar compact story ---------- */
function SidebarStory({ story }) {
  const [category, title, date, image, slug] = story;
  return (
    <Link
      href={`/latest-news/${category}/${slug}`}
      className="d-flex gap-3 align-items-start border-bottom pb-3 mb-3 text-reset text-decoration-none"
    >
      <img
        src={image}
        alt={title}
        width={64}
        height={48}
        className="flex-shrink-0 object-fit-cover border rounded-3"
        onError={(event) => {
          event.currentTarget.onerror = null;
          event.currentTarget.src = NEWS_IMAGE_FALLBACK;
        }}
      />
      <div className="flex-grow-1">
        <h3 className="fs-6 fw-semibold mb-1 lh-sm">{title}</h3>
        <p className="d-flex align-items-center gap-1 text-muted mb-0">
          <small>
            <i className="fa-regular fa-clock" aria-hidden="true" /> {date}
          </small>
        </p>
      </div>
    </Link>
  );
}

/* ---------- Small stacked list item used inside "split"/"featured" sections ---------- */
function MiniStory({ story }) {
  const [category, title, , image, slug, rawDate, excerpt] = story;
  return (
    <Link
      href={`/latest-news/${category}/${slug}`}
      className="d-flex gap-2 align-items-start text-reset text-decoration-none mb-3"
    >
      <NewsPhoto
        src={image}
        alt={title}
        width={80}
        height={64}
        className="flex-shrink-0 object-fit-cover border rounded-3"
      />
      <div className="flex-grow-1 min-w-0">
        <CategoryTag category={category} />
        <p className="small fw-semibold lh-sm mb-0 title-link">{title}</p>
      </div>
    </Link>
  );
}

/* ---------- Large image card used inside "split" section ---------- */
function BigImageCard({ story }) {
  const [category, title, date, image, slug, rawDate, excerpt] = story;
  return (
    <Link
      href={`/latest-news/${category}/${slug}`}
      className="text-reset text-decoration-none d-block"
    >
      <NewsPhoto
        src={image}
        alt={title}
        width={640}
        height={360}
        sizes="33vw"
        className="w-100 mb-2 object-fit-cover border rounded-3"
        style={{ height: 260 }}
      />
      <CategoryTag category={category} />
      <p className="fw-semibold lh-sm mb-1 title-link">{title}</p>
      {excerpt ? (
        <p className="small text-body-secondary mb-0">
          {truncateExcerpt(excerpt, 120)}
        </p>
      ) : null}
    </Link>
  );
}

/* ---------- Small square image card used in "grid" / "featured" sections ---------- */
function GridImageCard({ story }) {
  const [category, title, date, image, slug, rawDate, excerpt] = story;
  return (
    <Link
      href={`/latest-news/${category}/${slug}`}
      className="text-reset text-decoration-none d-block h-100"
    >
      <NewsPhoto
        src={image}
        alt={title}
        width={480}
        height={270}
        sizes="25vw"
        className="w-100 mb-2 object-fit-cover border rounded-3"
        style={{ height: 150 }}
      />
      <CategoryTag category={category} />
      <p className="small fw-semibold lh-sm mb-1 title-link">{title}</p>
      {excerpt ? (
        <p className="small text-body-secondary mb-0 d-none d-md-block">
          {truncateExcerpt(excerpt, 90)}
        </p>
      ) : null}
    </Link>
  );
}

/* ---------- Text-only headline card used as the "featured" leader ---------- */
function TextOnlyCard({ story }) {
  const [category, title, date, , slug, rawDate, excerpt] = story;
  return (
    <Link
      href={`/latest-news/${category}/${slug}`}
      className="text-reset text-decoration-none d-block h-100"
    >
      <CategoryTag category={category} />
      <p className="fw-bold lh-sm mb-2 title-link">{title}</p>
      {excerpt ? (
        <p className="small text-body-secondary mb-2">
          {truncateExcerpt(excerpt, 110)}
        </p>
      ) : null}
      {/* <p className="text-muted mb-0">
        <small>By equitypandit.com</small>
      </p> */}
    </Link>
  );
}

/* ---------- Empty-state placeholder shown when a category has no posts yet ---------- */
function EmptySectionNotice({ slug }) {
  return (
    <div className="border rounded p-4 text-center text-muted bg-light">
      No {titleFromSlug(slug)} news available right now.
    </div>
  );
}

function CategorySeparator({ banner }) {
  if (banner) {
    return (
      <div className="news-section-banner mb-4">
        <HomeAdBanner format={banner} />
      </div>
    );
  }
  return <div className="mb-4 border-top" />;
}

function MobileCategoryStory({ story, isLast }) {
  const [category, title, , image, slug] = story;

  return (
    <article
      className={`row g-3 align-items-start py-4${
        isLast ? "" : " border-bottom"
      }`}
    >
      <div className="col-4">
        <Link
          href={`/latest-news/${category}/${slug}`}
          className="d-block text-decoration-none"
          aria-label={title}
        >
          <div className="ratio ratio-16x9 overflow-hidden bg-body-tertiary">
            <NewsPhoto
              src={image}
              alt={title}
              width={320}
              height={180}
              sizes="33vw"
              className="w-100 h-100 object-fit-cover border rounded-3"
              loading="lazy"
            />
          </div>
        </Link>
      </div>

      <div className="col">
        <Link
          href={`/latest-news/${category}/${slug}`}
          className="d-block text-reset text-decoration-none"
        >
          <h3 className="fs-6 lh-sm fw-bold my-1 text-body-emphasis title-link">
            {title}
          </h3>
        </Link>
      </div>
    </article>
  );
}

/* ---------- One homepage category section (India / World / Business / …) ---------- */
function CategorySection({ slug, layout, stories }) {
  const mobileStories =
    layout === "grid" ? stories.slice(0, 4) : stories.slice(0, 5);

  return (
    <div className="mb-4">
      <SectionHeader
        title={`${titleFromSlug(slug)} News`}
        href={`/latest-news/${slug}`}
      />

      {!stories?.length && <EmptySectionNotice slug={slug} />}

      {!!stories?.length && (
        <>
          <div className="d-md-none">
            {mobileStories.map((story, idx) => (
              <MobileCategoryStory
                story={story}
                isLast={idx === mobileStories.length - 1}
                key={`${story[4]}-mobile-${idx}`}
              />
            ))}
          </div>

          <div className="d-none d-md-block">
            {layout === "grid" && (
              <div className="row row-cols-2 row-cols-md-4 g-3">
                {stories.slice(0, 4).map((story, idx) => (
                  <div
                    className={`col${idx < 3 ? " border-end" : ""}`}
                    key={`${story[4]}-${idx}`}
                  >
                    <GridImageCard story={story} />
                  </div>
                ))}
              </div>
            )}

            {layout === "split" && (
              <div className="row g-4">
                <div className="col-12 col-md-4">
                  {stories.slice(0, 3).map((story, idx) => (
                    <MiniStory story={story} key={`${story[4]}-${idx}`} />
                  ))}
                </div>
                <div className="col-12 col-md-8">
                  <div className="row row-cols-1 row-cols-sm-2 g-3">
                    {stories.slice(3, 5).map((story, idx) => (
                      <div className="col" key={`${story[4]}-${idx}`}>
                        <BigImageCard story={story} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {layout === "featured" && (
              <div className="row row-cols-2 row-cols-md-5 g-3">
                <div className="col border-end">
                  <TextOnlyCard story={stories[0]} />
                </div>
                {stories.slice(1, 5).map((story, idx) => (
                  <div
                    className={`col${idx < 3 ? " border-end" : ""}`}
                    key={`${story[4]}-${idx}`}
                  >
                    <GridImageCard story={story} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function getNewsStructuredData(route, title) {
  const pageUrl = `${siteUrl}${route.canonicalPath}`;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#webpage`,
    name: route.metaTitle ?? route.title,
    description: route.metaDescription ?? route.description,
    url: pageUrl,
    inLanguage: "en-IN",
    isPartOf: { "@id": `${siteUrl}/#website` },
    publisher: { "@id": `${siteUrl}/#organization` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        {
          "@type": "ListItem",
          position: 2,
          name: title,
          item: pageUrl,
        },
      ],
    },
  };
}

export function NewsLanding({
  route,
  pageWrapper = true,
  initialPosts = [],
  marketPulse,
}) {
  const selected = route.params?.category;
  const categoryTitle = selected
    ? titleFromSlug(selected)
    : "Indian Stock Market News";

  // Breadcrumbs: Home > News > India (on category pages), Home > Latest News (on homepage)
  const breadcrumbs = selected
    ? [
        { label: "Home", href: "/" },
        { label: "News", href: "/latest-news" },
        { label: categoryTitle, href: route.canonicalPath },
      ]
    : [
        { label: "Home", href: "/" },
        { label: "News", href: route.canonicalPath },
      ];

  if (!selected) {
    const content = (
      <BootstrapPageShell>
        <div className="news-content">
          <div className="d-flex flex-column flex-md-row justify-content-between gap-2 mb-3 mb-xl-0">
            <div className="min-w-0">
              <Breadcrumbs breadcrumbs={breadcrumbs} prefetch={false} />
            </div>
            <div className="flex-shrink-0">
              <DhanScanxActions />
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 mb-2">
            <h1
              className="fs-3 fw-bold lh-sm mb-2 text-body-emphasis"
              title={categoryTitle}
            >
              {categoryTitle}
            </h1>
            <InfoPopover description={route.description} />
          </div>
          <Suspense fallback={<LatestPlaceholder />}>
            <LatestFeed initialPosts={initialPosts} />
          </Suspense>
        </div>
      </BootstrapPageShell>
    );

    if (!pageWrapper) return content;
    return (
      <main id="main-content" className="news-page news-index">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              getNewsStructuredData(route, categoryTitle),
            ).replace(/</g, "\\u003c"),
          }}
        />
        {content}
      </main>
    );
  }

  return (
    <NewsCategory
      key={selected}
      route={route}
      selected={selected}
      breadcrumbs={breadcrumbs}
      categoryTitle={categoryTitle}
      pageWrapper={pageWrapper}
      initialPosts={initialPosts}
      marketPulse={marketPulse}
    />
  );
}

function LatestPlaceholder() {
  return (
    <div className="min-vh-100" aria-busy="true" data-route-loading>
      <div className="row g-0 border mb-4">
        <div className="col-md-5">
          <div className="ratio ratio-16x9 bg-body-tertiary" />
        </div>
        <div className="col-md-7 p-3 p-md-4 text-secondary">
          <span className="placeholder col-3" />
          <div className="placeholder col-10 my-3 fs-4" />
          <span className="placeholder col-6" />
        </div>
      </div>
      <p className="text-muted py-4">Loading latest news…</p>
    </div>
  );
}

function LatestFeed({ initialPosts }) {
  const posts = Array.isArray(initialPosts) ? initialPosts : use(initialPosts);
  const pageSize = STRIP_PER_PAGE + 1;
  const [stories, setStories] = useState(() => posts.map(mapPost));
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(posts.length === pageSize);
  const [loading, setLoading] = useState(!posts.length);

  // A failed server request can retry once on the client. Populate the
  // headline and the four cards from that same response.
  useEffect(() => {
    if (posts.length) return;
    const controller = new AbortController();
    const params = new URLSearchParams({
      per_page: String(pageSize),
      page: "1",
    });
    fetchNewsJson(params, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setStories(data.map(mapPost));
        setHasMore(data.length === pageSize);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [posts.length, pageSize]);

  async function loadMore() {
    const nextPage = page + 1;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        per_page: String(pageSize),
        page: String(nextPage),
      });
      const { data } = await fetchNewsJson(params);
      const next = data.map(mapPost);
      setStories((current) => {
        const seen = new Set(current.map((story) => story[4]));
        return [...current, ...next.filter((story) => !seen.has(story[4]))];
      });
      setHasMore(next.length === pageSize);
      setPage(nextPage);
    } finally {
      setLoading(false);
    }
  }

  if (loading && !stories.length) return <LatestPlaceholder />;

  return (
    <>
      <FeaturedStory story={stories[0]} />
      <LatestNewsStrip
        stories={stories.slice(
          1,
          hasMore ? 1 + page * STRIP_PER_PAGE : undefined,
        )}
        hasMore={hasMore}
        isLoadingMore={loading}
        onLoadMore={loadMore}
      />
      <div className="row g-4 mt-2">
        <div className="col-12">
          {HOME_SECTIONS.map(({ slug, layout, bannerBefore }) => (
            <Fragment key={slug}>
              <CategorySeparator banner={bannerBefore} />
              <DeferredNewsSection slug={slug} layout={layout} />
            </Fragment>
          ))}
        </div>
      </div>
    </>
  );
}

function DeferredNewsSection({ slug, layout }) {
  const marker = useRef(null);
  const [stories, setStories] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let observer;
    async function load() {
      observer?.disconnect();
      const params = new URLSearchParams({
        category: slug,
        per_page: String(
          layout === "grid" ? SECTION_PER_PAGE : SECTION_PER_PAGE + 1,
        ),
        page: "1",
      });
      try {
        const { data } = await fetchNewsJson(params, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setStories(data.map(mapPost));
      } catch {
        if (!controller.signal.aborted) setStories([]);
      }
    }

    if (marker.current && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) load();
        },
        { rootMargin: "250px 0px" },
      );
      observer.observe(marker.current);
    } else {
      load();
    }
    return () => {
      observer?.disconnect();
      controller.abort();
    };
  }, [slug, layout]);

  if (stories)
    return <CategorySection slug={slug} layout={layout} stories={stories} />;
  return (
    <div ref={marker} aria-busy="true" style={{ minHeight: "23rem" }}>
      <SectionHeader
        title={`${titleFromSlug(slug)} News`}
        href={`/latest-news/${slug}`}
      />
      <p className="text-muted py-3">Loading latest news…</p>
    </div>
  );
}

function CategoryFeed({ selected, initialPosts }) {
  const posts = Array.isArray(initialPosts) ? initialPosts : use(initialPosts);
  const {
    items: liveStories,
    setItems: setLiveStories,
    isLoading,
    setIsLoading,
    page,
    setPage,
    hasMore,
    setHasMore,
    skipInitialFetchOnce,
  } = useFastInitialData({
    initialData: posts,
    mapItem: mapPost,
    pageSize: PER_PAGE,
  });

  const [isLoadingMore, setIsLoadingMore] = useState(false);

  async function loadPage(pageNum, { append = false } = {}) {
    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }

    try {
      const params = new URLSearchParams({
        per_page: String(PER_PAGE),
        page: String(pageNum),
      });
      if (selected) params.set("category", selected);

      const json = await fetchNewsJson(params);
      const posts = (json.data ?? []).map(mapPost);

      if (append) {
        setLiveStories((prev) => [...prev, ...posts]);
      } else {
        setLiveStories(posts);
      }

      setPage(pageNum);
      setHasMore(posts.length === PER_PAGE);
    } catch {
      if (!append) {
        setLiveStories([]);
      }
      setHasMore(false);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }

  useEffect(() => {
    if (skipInitialFetchOnce()) return;
    loadPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, skipInitialFetchOnce]);

  return (
    <CategoryNewsList
      category={selected}
      stories={liveStories}
      isLoading={isLoading}
      hasMore={hasMore}
      isLoadingMore={isLoadingMore}
      onLoadMore={() => loadPage(page + 1, { append: true })}
    />
  );
}

function NewsCategory({
  route,
  selected,
  breadcrumbs,
  categoryTitle,
  pageWrapper,
  initialPosts,
  marketPulse,
}) {
  const showBanners = newsCategories.includes(selected);
  const categoryContent = (
    <>
      <BootstrapPageShell>
        <div className="news-content">
          <Breadcrumbs breadcrumbs={breadcrumbs} prefetch={false} />
          <div className="d-flex align-items-center gap-2 mb-2">
            <h1
              className="fs-3 fw-bold lh-sm mb-2 text-body-emphasis"
              title={categoryTitle}
            >
              {categoryTitle}
            </h1>
            <InfoPopover description={route.description} />
          </div>

          <NewsCategoryTabs activeTab={selected} />

          <div className="row gx-3 gx-xl-4">
            <Suspense
              fallback={
                <div
                  className="col-md-9 min-vh-100"
                  aria-busy="true"
                  data-route-loading
                >
                  <p className="text-muted py-5 text-center" role="status">
                    Loading latest news…
                  </p>
                </div>
              }
            >
              <CategoryFeed selected={selected} initialPosts={initialPosts} />
            </Suspense>
            {marketPulse ? (
              <aside
                className={showBanners ? "col-md-3 d-flex flex-column" : "col-md-3"}
                aria-label="Market overview"
              >
                <div className="seo-side-stack">{marketPulse}</div>
                {showBanners && (
                  <div className="order-md-first mt-3 mt-md-0 mb-md-3">
                    <HomeAdBanner format="rectangle" />
                  </div>
                )}
              </aside>
            ) : null}
          </div>
        </div>
      </BootstrapPageShell>
    </>
  );

  if (!pageWrapper) return categoryContent;

  return (
    <main id="main-content" className="news-page news-index">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getNewsStructuredData(route, categoryTitle),
          ).replace(/</g, "\\u003c"),
        }}
      />
      {categoryContent}
    </main>
  );
}
