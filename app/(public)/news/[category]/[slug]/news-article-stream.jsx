"use client";

import { useEffect, useRef, useState } from "react";
import { BootstrapPageShellXl } from "../../../../../components/bootstrap-page-shell-xl";
import { HomeAdBanner } from "../../../../../components/home-ad-banner";
import { titleFromSlug } from "../../../../../lib/routes";
import { Breadcrumbs } from "../../../../../components/breadcrumbs";
import { StickySidebar } from "../../../../../components/common/sticky-sidebar";
import NewsSidebar, { NewsRelatedStocks } from "../../news-sidebar";

export function NewsArticleStream({
  category,
  initialPost,
  followingPosts,
  marketPulse,
}) {
  const [posts, setPosts] = useState(() => {
    const seen = new Set();
    return [initialPost, ...followingPosts].filter((post) => {
      if (!post || seen.has(post.id)) return false;
      seen.add(post.id);
      return true;
    });
  });
  const [activePost, setActivePost] = useState(initialPost);
  const [nextPage, setNextPage] = useState(2);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadMoreRef = useRef(null);
  const loadingMoreRef = useRef(false);
  const categoryLabel = titleFromSlug(category);

  useEffect(() => {
    const marker = loadMoreRef.current;
    if (!marker || !hasMore) return;

    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || loadingMoreRef.current) return;
        loadingMoreRef.current = true;
        setIsLoadingMore(true);

        try {
          const params = new URLSearchParams({
            category,
            page: String(nextPage),
            per_page: String(nextPage === 2 ? 2 : 6),
            exclude: String(initialPost.id),
            include_content: "1",
          });
          const response = await fetch(`/api/news?${params}`);
          const json = await response.json();
          if (!response.ok) throw new Error("News request failed");

          const incoming = json.data ?? [];
          setPosts((current) => {
            const existingIds = new Set(current.map((post) => post.id));
            return [
              ...current,
              ...incoming.filter((post) => !existingIds.has(post.id)),
            ];
          });
          setNextPage(nextPage + 1);
          setHasMore(nextPage < (json.meta?.totalPages ?? nextPage));
        } catch {
          setHasMore(false);
        } finally {
          loadingMoreRef.current = false;
          setIsLoadingMore(false);
        }
      },
      { rootMargin: "1800px 0px" },
    );

    observer.observe(marker);
    return () => observer.disconnect();
  }, [category, hasMore, initialPost.id, isLoadingMore, nextPage]);

  useEffect(() => {
    const elements = Array.from(
      document.querySelectorAll("[data-news-article]"),
    );
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;

        const nextPost = posts.find(
          (post) => String(post.id) === visible.target.dataset.newsArticle,
        );
        if (!nextPost) return;

        setActivePost(nextPost);
        const path = `/news/${category}/${nextPost.slug}`;
        if (window.location.pathname !== path) {
          window.history.replaceState(window.history.state, "", path);
        }
      },
      { rootMargin: "-25% 0px -55%", threshold: [0, 0.15, 0.5] },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [category, posts]);

  useEffect(() => {
    const formatTable = (table) => {
      table.classList.add(
        "table",
        "table-bordered",
        "table-hover",
        "align-middle",
        "mb-0",
      );

      if (!table.querySelector("thead")) {
        const firstRow =
          table.querySelector("tbody > tr") ||
          table.querySelector(":scope > tr");

        if (firstRow) {
          const thead = document.createElement("thead");
          table.insertBefore(thead, table.firstElementChild);
          thead.appendChild(firstRow);
        }
      }

      table.querySelectorAll("thead > tr:first-child > td").forEach((cell) => {
        const header = document.createElement("th");
        header.innerHTML = cell.innerHTML;
        Array.from(cell.attributes).forEach((attribute) =>
          header.setAttribute(attribute.name, attribute.value),
        );
        header.scope = "col";
        cell.replaceWith(header);
      });

      table
        .querySelectorAll("thead th, tbody td")
        .forEach((cell) => cell.classList.add("align-middle"));
      if (table.closest(".table-responsive")) return;

      const wrapper = document.createElement("div");
      wrapper.className = "table-responsive";
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    };

    const contentElements = Array.from(
      document.querySelectorAll(".news-article-content"),
    );
    const observers = contentElements.map((contentElement) => {
      contentElement.querySelectorAll("table").forEach(formatTable);
      const observer = new MutationObserver(() => {
        contentElement.querySelectorAll("table").forEach(formatTable);
      });
      observer.observe(contentElement, { childList: true, subtree: true });
      return observer;
    });

    return () => observers.forEach((observer) => observer.disconnect());
  }, [posts]);

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "News", href: "/news" },
    { label: categoryLabel, href: `/news/${category}` },
    {
      label: activePost.title || titleFromSlug(activePost.slug),
      href: `/news/${category}/${activePost.slug}`,
    },
  ];

  return (
    <>
      <BootstrapPageShellXl>
        <div className="news-content">
          <div className="row g-4 align-items-start">
            <div className="col-xl-9">
              <Breadcrumbs breadcrumbs={breadcrumbs} />

              <h1
                className="fs-2 fw-bold lh-sm text-body-emphasis mb-3"
                title={activePost.title}
              >
                {activePost.title}
              </h1>
              {posts.map((post, index) => (
                <article
                  className={`news-stream-article${index ? " " : ""}`}
                  data-news-article={post.id}
                  key={post.id}
                >
                  {/* ========== META HEADER ========== */}
                  <header
                    className={
                      index ? "py-4 border-top px-0 px-md-0" : "px-0 px-md-0"
                    }
                  >
                    {index ? (
                      <h2
                        className="fs-1 fw-bold lh-sm text-body-emphasis mt-2 mb-1"
                        title={post.title}
                      >
                        {post.title}
                      </h2>
                    ) : null}

                    {/* Meta row: source | author | category  +  action icons */}
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                      <div className="d-flex flex-wrap align-items-center gap-2 small text-muted">
                        <style>
                          {`
                        .logo-light {
                          display: block;
                        }

                        .logo-dark {
                          display: none;
                        }

                        [data-bs-theme="dark"] .logo-light {
                          display: none;
                        }

                        [data-bs-theme="dark"] .logo-dark {
                          display: block;
                        }
                      `}
                        </style>

                        {/* Light mode logo (black logo) */}
                        <img
                          src="/images/brand/logo-black.png"
                          height={20}
                          alt="EquityPandit"
                          className="logo-light"
                        />

                        {/* Dark mode logo (white logo) */}
                        <img
                          src="/images/brand/logo-white.png"
                          height={20}
                          alt="EquityPandit"
                          className="logo-dark"
                        />

                        <span className="opacity-50">|</span>
                        {post.author ? (
                          <>
                            {post.author}
                            <span className="opacity-50">|</span>
                          </>
                        ) : null}
                        {categoryLabel}
                      </div>

                      {/* Action icons (share, bookmark, text size, comments) */}
                      <div className="d-none d-md-flex align-items-center gap-3 text-muted">
                        <button
                          type="button"
                          className="btn btn-link p-0 text-muted"
                          aria-label="Share"
                          onClick={() => {
                            if (navigator.share) {
                              navigator.share({
                                title: post.title,
                                url: window.location.href,
                              });
                            } else {
                              navigator.clipboard?.writeText(
                                window.location.href,
                              );
                            }
                          }}
                        >
                          <i
                            className="fa-solid fa-share-nodes"
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          className="btn btn-link p-0 text-muted"
                          aria-label="Bookmark"
                        >
                          <i
                            className="fa-regular fa-bookmark"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    {/* Published date */}
                    <p className="d-flex d-md-block align-items-center justify-content-between small text-muted mb-3">
                      Published on: {formatFullDate(post.date)}
                      <span className="d-flex d-md-none align-items-center gap-3">
                        <button
                          type="button"
                          className="btn btn-link p-0 text-muted"
                          aria-label="Share"
                          onClick={() => {
                            if (navigator.share) {
                              navigator.share({
                                title: post.title,
                                url: window.location.href,
                              });
                            } else {
                              navigator.clipboard?.writeText(
                                window.location.href,
                              );
                            }
                          }}
                        >
                          <i
                            className="fa-solid fa-share-nodes"
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          className="btn btn-link p-0 text-muted"
                          aria-label="Bookmark"
                        >
                          <i
                            className="fa-regular fa-bookmark"
                            aria-hidden="true"
                          />
                        </button>
                      </span>
                    </p>
                  </header>

                  {/* Hero image with photo-credit overlay */}
                  {post.image ? (
                    <figure
                      className="position-relative mb-4"
                      style={{ maxWidth: 900 }}
                    >
                      <img
                        src={post.image}
                        alt={post.title}
                        className="img-fluid"
                        loading={index ? "lazy" : "eager"}
                        decoding="async"
                        fetchPriority={index ? "auto" : "high"}
                      />
                      {post.imageCredit ? (
                        <div
                          className="position-absolute top-0 start-0 px-2 py-1 small text-white"
                          style={{ background: "rgba(0,0,0,0.55)" }}
                        >
                          © {post.imageCredit}
                        </div>
                      ) : null}
                      {post.imageCaption ? (
                        <figcaption className="small text-body-emphasis mt-3 text-center">
                          {post.imageCaption}
                        </figcaption>
                      ) : null}
                    </figure>
                  ) : null}

                  <div className="mb-4">
                    <NewsRelatedStocks post={post} />
                  </div>

                  {/* Article body – inset/narrower than the full-bleed image above */}
                  <div className="pe-xl-5 me-xl-5">
                    <div
                      className="news-article-content text-body-emphasis"
                      style={{ textAlign: "justify" }}
                      dangerouslySetInnerHTML={{
                        __html: withArticleContentClasses(post.content),
                      }}
                    />
                  </div>
                  {index === 0 && (
                    <div className="my-4">
                      <HomeAdBanner format="wide" />
                    </div>
                  )}
                </article>
              ))}
              <div
                ref={loadMoreRef}
                className="py-4 text-center text-muted small"
                aria-live="polite"
              >
                {isLoadingMore
                  ? "Loading more news…"
                  : hasMore
                    ? "Scroll for more news"
                    : "You’re up to date"}
              </div>
            </div>

            {/* ===================== SIDEBAR ===================== */}
            <StickySidebar className="col-xl-3 d-none d-xl-block">
              <NewsSidebar post={activePost} marketPulse={marketPulse} />
              <div className="mt-3">
                <HomeAdBanner format="rectangle" />
              </div>
            </StickySidebar>
          </div>
        </div>
      </BootstrapPageShellXl>
    </>
  );
}

/* ---------- Helpers ---------- */

function withArticleContentClasses(content = "") {
  const html = [
    ["h2", "fs-4 fw-bold lh-sm mt-4 mb-3 text-body-emphasis"],
    ["h3", "fs-5 fw-bold lh-sm mt-4 mb-2 text-body-emphasis"],
    ["p", "fs-6 lh-lg mb-2 text-body-secondary"],
    ["strong", "text-body-emphasis"],
    ["b", "text-body-emphasis"],
    ["em", "text-body-emphasis"],
    ["mark", "text-body-emphasis"],
    ["li", "text-body-emphasis lh-lg mb-2"],
  ].reduce(
    (html, [tagName, className]) =>
      addClassesToHtmlTag(html, tagName, className),
    String(content),
  );

  return addEmphasisToNumberedPoints(html);
}

function addEmphasisToNumberedPoints(html) {
  return html.replace(
    /<p\b([^>]*)>([\s\S]*?)<\/p>/gi,
    (paragraph, attributes = "", content) => {
      const plainText = content
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;|&#160;/gi, " ")
        .trim();
      if (!/^\d+[.)]\s*\S/.test(plainText)) return paragraph;

      const classAttribute = attributes.match(/\sclass=(["'])(.*?)\1/i);
      if (classAttribute) {
        const classNames = classAttribute[2]
          .split(/\s+/)
          .filter(
            (className) => className && className !== "text-body-secondary",
          );
        if (!classNames.includes("text-body-emphasis")) {
          classNames.push("text-body-emphasis");
        }
        attributes = attributes.replace(
          classAttribute[0],
          ` class=${classAttribute[1]}${classNames.join(" ")}${classAttribute[1]}`,
        );
        return `<p${attributes}>${content}</p>`;
      }

      return `<p${attributes} class="text-body-emphasis">${content}</p>`;
    },
  );
}

function addClassesToHtmlTag(html, tagName, className) {
  const openTagPattern = new RegExp(`<${tagName}(\\s[^>]*)?>`, "gi");

  return html.replace(openTagPattern, (match, attrs = "") => {
    if (/\sclass\s*=/.test(attrs)) {
      return `<${tagName}${attrs.replace(
        /\sclass=(["'])(.*?)\1/i,
        (_, quote, currentClassName) =>
          ` class=${quote}${currentClassName} ${className}${quote}`,
      )}>`;
    }

    return `<${tagName}${attrs} class="${className}">`;
  });
}

function formatFullDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function formatSlugLabel(value = "") {
  return String(value)
    .split("-")
    .filter(Boolean)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");
}
