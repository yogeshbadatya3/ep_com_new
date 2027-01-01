"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function LatestIpoNews({ initialNews, loadNews }) {
  const [news, setNews] = useState(initialNews?.posts || []);
  const [page, setPage] = useState(initialNews?.page || 1);
  const [hasMore, setHasMore] = useState(initialNews ? Boolean(initialNews.hasMore) : false);
  const [isLoading, setIsLoading] = useState(!initialNews);

  useEffect(() => {
    if (initialNews || !loadNews) return;

    setIsLoading(true);
    loadNews(1)
      .then((result) => {
        setNews(result?.posts || []);
        setPage(result?.page || 1);
        setHasMore(Boolean(result?.hasMore));
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [initialNews, loadNews]);

  function loadMore() {
    setIsLoading(true);
    loadNews(page + 1)
      .then((result) => {
        setNews((current) => [...current, ...(result?.posts || [])]);
        setPage(result?.page || page + 1);
        setHasMore(Boolean(result?.hasMore));
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }

  if (!news.length && !isLoading) {
    return (
      <section className="mt-4" aria-labelledby="latest-ipo-news-heading">
        <h2 id="latest-ipo-news-heading" className="h5 fw-bold mb-3">
          Latest IPO News
        </h2>
        <p className="text-muted small mb-0">No latest IPO news is available right now.</p>
      </section>
    );
  }

  return (
    <section className="mt-5" aria-labelledby="latest-news-heading">
      <h2
        id="latest-news-heading"
        className="fs-4 fw-bold mb-3 text-body-emphasis"
      >
        Latest News
      </h2>

      <div aria-label="Latest IPO news articles">
        {news.map((item) => (
          <article className="border-top py-3" key={item.id}>
            <Link
              href={`/latest-news/ipo/${item.slug}`}
              className="text-decoration-none text-dark d-block"
            >
              <div className="row g-3">
                <div className="col-4 col-xl-3">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="img-fluid w-100"
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/images/home/services/EP.jpg";
                      }}
                    />
                  ) : null}
                </div>

                <div className="col-8 col-xl-9">
                  <h3 className="fs-5 fw-bold mb-2 text-body-emphasis d-none d-xl-block">
                    {item.title}
                  </h3>
                  <h3 className="fs-6 fw-bold mb-2 text-body-emphasis d-xl-none">
                    {item.title}
                  </h3>
                  {item.excerpt ? (
                    <p className="d-none d-md-block text-body-secondary mb-0">
                      <span className="text-body-secondary"
                        style={{
                          display: "-webkit-box",
                          WebkitBoxOrient: "vertical",
                          WebkitLineClamp: 2,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {item.excerpt}
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>
            </Link>
          </article>
        ))}
        {hasMore ? (
          <div className="text-center my-4">
            <button
              type="button"
              className="btn btn-sm btn-outline-primary px-5 py-2 fw-semibold text-uppercase"
              onClick={loadMore}
              disabled={isLoading}
            >
              {isLoading ? "Loading..." : "Load more posts"}
              <i className="fa-solid fa-arrows-rotate ms-2" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
