import Link from "next/link";
import { notFound } from "next/navigation";

import { BootstrapPageShell } from "../../../../components/bootstrap-page-shell";
import { Breadcrumbs } from "../../../../components/breadcrumbs";
import {
  WORDPRESS_EMBED_FIELDS,
  WORDPRESS_POST_LIST_FIELDS,
  getWordPressPostsPage,
  stripHtml
} from "../../../../lib/services/news";
import { fetchWordPressJson } from "../../../../lib/services/clients/wordpress-client";
import { getRobots } from "../../../../lib/seo-env";
import { getSeoKeywords } from "../../../../lib/seo-keywords";
import { siteUrl, titleFromSlug } from "../../../../lib/routes";

export const revalidate = 0;

const TAG_POSTS_PER_PAGE = 20;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const tag = await getWordPressTag(slug);
  const label = tag?.name || titleFromSlug(slug);

  if (!tag) {
    return {
      // These titles end with the brand, so skip the layout template
      title: { absolute: "Tag Not Found - EquityPandit" },
      description: "The requested EquityPandit tag archive could not be found.",
      keywords: getSeoKeywords(["EquityPandit tag archive"]),
      robots: getRobots()
    };
  }

  const title = `${label} Archives - EquityPandit`;
  const description = `Read the latest EquityPandit articles tagged ${label}.`;

  return {
    title: { absolute: title },
    description,
    keywords: getSeoKeywords([label, `${label} news`, `${label} articles`]),
    robots: getRobots(),
    alternates: {
      canonical: `/tag/${tag.slug}`
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/tag/${tag.slug}`,
      siteName: "EquityPandit",
      type: "website",
      images: [`${siteUrl}/images/brand/og-image.webp`],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${siteUrl}/images/brand/og-image.webp`],
    }
  };
}

export default async function TagArchivePage({ params }) {
  const { slug } = await params;
  const tag = await getWordPressTag(slug);

  if (!tag) {
    notFound();
  }

  const { posts, total } = await getWordPressPostsPage(
    {
      tags: String(tag.id),
      page: "1",
      per_page: String(TAG_POSTS_PER_PAGE),
      orderby: "date",
      order: "desc",
      status: "publish",
      _embed: WORDPRESS_EMBED_FIELDS,
      _fields: WORDPRESS_POST_LIST_FIELDS
    },
    { revalidate }
  );
  const rows = Array.isArray(posts) ? posts.map(normalizePost).filter(Boolean) : [];
  const label = tag.name || titleFromSlug(tag.slug);
  const pageUrl = `${siteUrl}/tag/${tag.slug}`;
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Tag", href: "/latest-news" },
    { label, href: `/tag/${tag.slug}` }
  ];
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${label} Archives`,
    description: `Latest EquityPandit articles tagged ${label}.`,
    url: pageUrl,
    isPartOf: {
      "@type": "WebSite",
      name: "EquityPandit",
      url: siteUrl
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: total,
      itemListElement: rows.map((post, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: post.title,
        url: `${siteUrl}${post.href}`
      }))
    }
  };

  return (
    <main id="main-content" className="news-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c")
        }}
      />
      <BootstrapPageShell>
        <Breadcrumbs breadcrumbs={breadcrumbs} />
        <div className="news-content">
          <div className="mb-4">
            <p className="eyebrow mb-2">Tag</p>
            <h1 className="fs-3 fw-bold lh-sm text-body-emphasis mb-2">
              {label} Archives
            </h1>
            <p className="text-body-secondary mb-0">
              {total} articles tagged {label}.
            </p>
          </div>

          <div className="row g-4">
            <div className="col-12 col-xl-9">
              {rows.length ? (
                rows.map((post) => (
                  <article className="border-bottom py-3" key={post.id}>
                    <Link
                      className="text-reset text-decoration-none"
                      href={post.href}
                    >
                      <p className="text-uppercase small fw-bold text-danger mb-1">
                        {titleFromSlug(post.categorySlug || "news")}
                      </p>
                      <h2 className="fs-5 fw-bold lh-sm mb-2">{post.title}</h2>
                      {post.excerpt ? (
                        <p className="text-body-secondary mb-2">
                          {post.excerpt}
                        </p>
                      ) : null}
                      {post.date ? (
                        <p className="small text-muted mb-0">
                          {formatDate(post.date)}
                        </p>
                      ) : null}
                    </Link>
                  </article>
                ))
              ) : (
                <div className="border rounded bg-body-tertiary text-muted text-center p-5">
                  No articles are available for this tag right now.
                </div>
              )}
            </div>
          </div>
        </div>
      </BootstrapPageShell>
    </main>
  );
}

async function getWordPressTag(slug) {
  const normalizedSlug = String(slug || "").trim().toLowerCase();

  if (!normalizedSlug) {
    return null;
  }

  const { data } = await fetchWordPressJson("tags", {
    params: {
      slug: normalizedSlug,
      hide_empty: "true",
      _fields: "id,slug,name,count"
    },
    revalidate
  });

  return Array.isArray(data) ? (data[0] ?? null) : null;
}

function normalizePost(post) {
  const terms = post?._embedded?.["wp:term"]?.flat?.() ?? [];
  const category = terms.find((term) => term?.taxonomy === "category");
  const categorySlug = category?.slug || "news";
  const slug = String(post?.slug || "").trim();

  if (!slug) {
    return null;
  }

  return {
    id: post.id,
    slug,
    title: stripHtml(post?.title?.rendered),
    excerpt: stripHtml(post?.excerpt?.rendered),
    date: post.date,
    categorySlug,
    href: `/latest-news/${categorySlug}/${slug}`
  };
}

function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}
