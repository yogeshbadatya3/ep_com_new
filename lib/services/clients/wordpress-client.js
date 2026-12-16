import "server-only";

import http from "node:http";
import https from "node:https";

import { WORDPRESS_API, WORDPRESS_DATA_TOKEN } from "../../server-api-config";
import { createTimeoutSignal } from "./api-timeout";

export function wordpressUrl(path) {
  return `${WORDPRESS_API}/${String(path).replace(/^\/+/, "")}`;
}

// WordPress checks DATA_TOKEN on every REST request, including the internal
// ones it makes for _embed, which never carry the token. Those embeds come back
// as 403 errors, so the media, terms and authors are fetched here in batches
// and put back in _embedded, where the pages read them. If WordPress embeds
// them itself, nothing extra is fetched.
export async function fetchWordPressJson(path, options = {}) {
  const embed = options.params?._embed;

  if (!embed) {
    return requestWordPressJson(path, options);
  }

  const result = await requestWordPressJson(path, {
    ...options,
    params: {
      ...options.params,
      _fields: withEmbedIdFields(options.params._fields),
    },
  });

  if (result.data) {
    await fillEmbedded(
      Array.isArray(result.data) ? result.data : [result.data],
      String(embed),
      options,
    );
  }

  return result;
}

// The homepage uses only a thumbnail and a category for each story. Request
// those IDs directly instead of asking WordPress to expand all taxonomies,
// then retrying failed embeds (including unused tags) with the token.
export async function fetchHomeNewsPosts(params, timeoutMs, onHeroImage) {
  const fields = "id,slug,title,excerpt,date,featured_media,categories";
  const { data } = await requestWordPressJson("posts", {
    params: {
      ...params,
      _fields: onHeroImage ? fields + ",yoast_head_json.og_image" : fields,
    },
    timeoutMs,
  });
  if (!Array.isArray(data) || !data.length) return [];

  // An early hint only. The featured media below remains authoritative even
  // when an editor chooses a different social image.
  if (onHeroImage && data[0].featured_media) {
    onHeroImage(data[0].yoast_head_json?.og_image?.[0]?.url);
  }

  const [media, categories] = await Promise.all([
    fetchByIds(
      "media",
      data.map((post) => post.featured_media),
      "id,source_url",
      { timeoutMs },
    ),
    fetchByIds(
      "categories",
      data.flatMap((post) => post.categories ?? []),
      "id,name,slug,taxonomy",
      { timeoutMs },
    ),
  ]);
  return data.map(({ yoast_head_json, ...post }) => ({
    ...post,
    _embedded: {
      "wp:featuredmedia": pick(media, [post.featured_media]),
      "wp:term": [pick(categories, post.categories)],
    },
  }));
}

const EMBED_TYPES = ["author", "wp:featuredmedia", "wp:term"];
const EMBED_ID_FIELDS = ["author", "featured_media", "categories", "tags"];
const MEDIA_FIELDS = "id,source_url,alt_text,media_details,caption";
const TERM_FIELDS = "id,name,slug,taxonomy,link";
const USER_FIELDS = "id,name,slug,link";

// The embeds are rebuilt from these ids, so _fields has to keep them.
function withEmbedIdFields(fields) {
  if (!fields) {
    return fields;
  }

  const names = String(fields)
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);

  return [...new Set([...names, ...EMBED_ID_FIELDS])].join(",");
}

async function fillEmbedded(posts, embed, { headers, timeoutMs } = {}) {
  const types = getEmbedTypes(embed).filter((type) =>
    posts.some((post) => !isEmbedded(post?._embedded?.[type])),
  );

  if (types.length === 0) {
    return;
  }

  const ids = (field) => posts.flatMap((post) => [].concat(post?.[field] ?? []));
  const request = { headers, timeoutMs };
  const [media, categories, tags, users] = await Promise.all([
    types.includes("wp:featuredmedia")
      ? fetchByIds("media", ids("featured_media"), MEDIA_FIELDS, request)
      : null,
    types.includes("wp:term")
      ? fetchByIds("categories", ids("categories"), TERM_FIELDS, request)
      : null,
    types.includes("wp:term")
      ? fetchByIds("tags", ids("tags"), TERM_FIELDS, request)
      : null,
    types.includes("author")
      ? fetchByIds("users", ids("author"), USER_FIELDS, request)
      : null,
  ]);

  posts.forEach((post) => {
    const embedded = { ...post._embedded };

    if (media && !isEmbedded(embedded["wp:featuredmedia"])) {
      setEmbedded(embedded, "wp:featuredmedia", pick(media, [post.featured_media]));
    }

    if (categories && tags && !isEmbedded(embedded["wp:term"])) {
      // Same shape as WordPress: one array per taxonomy.
      embedded["wp:term"] = [
        pick(categories, post.categories),
        pick(tags, post.tags),
      ];
    }

    if (users && !isEmbedded(embedded.author)) {
      setEmbedded(embedded, "author", pick(users, [post.author]));
    }

    post._embedded = embedded;
  });
}

function getEmbedTypes(embed) {
  const names = embed.split(",").map((name) => name.trim());

  if (names.some((name) => name === "1" || name === "true")) {
    return EMBED_TYPES;
  }

  return EMBED_TYPES.filter((type) => names.includes(type));
}

// WordPress puts an error object in place of an embed it could not load.
function isEmbedded(value) {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    !value.flat().some((item) => !item || item.code)
  );
}

function setEmbedded(embedded, type, items) {
  if (items.length > 0) {
    embedded[type] = items;
  } else {
    delete embedded[type];
  }
}

function pick(itemsById, ids = []) {
  return [].concat(ids ?? []).map((id) => itemsById.get(id)).filter(Boolean);
}

async function fetchByIds(path, ids, fields, request) {
  const uniqueIds = [...new Set(ids.filter((id) => Number(id) > 0))];
  const chunks = [];

  // WordPress returns at most 100 items per page.
  for (let index = 0; index < uniqueIds.length; index += 100) {
    chunks.push(uniqueIds.slice(index, index + 100));
  }

  const results = await Promise.all(
    chunks.map((chunk) =>
      requestWordPressJson(path, {
        ...request,
        params: {
          include: chunk.join(","),
          per_page: String(chunk.length),
          _fields: fields,
        },
      }),
    ),
  );

  return new Map(
    results
      .flatMap(({ data }) => (Array.isArray(data) ? data : []))
      .map((item) => [item.id, item]),
  );
}

async function requestWordPressJson(
  path,
  { headers = {}, params, timeoutMs = 8000 } = {},
) {
  const { signal, cleanup } = createTimeoutSignal(timeoutMs);

  try {
    const url = new URL(wordpressUrl(path));

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          if (Array.isArray(value)) {
            value.forEach((item) => {
              if (item !== undefined && item !== null && item !== "") {
                url.searchParams.append(`${key}[]`, String(item));
              }
            });
          } else {
            url.searchParams.set(key, String(value));
          }
        }
      });
    }

    // WordPress rejects requests without this token and only reads it from
    // the URL, so the URL must never reach the browser.
    if (WORDPRESS_DATA_TOKEN) {
      url.searchParams.set("DATA_TOKEN", WORDPRESS_DATA_TOKEN);
    }

    const { body, ...response } = await getWordPress(url, {
      headers: { Accept: "application/json", ...headers },
      signal,
    });

    if (!response.ok) {
      return { data: null, response };
    }

    return {
      data: JSON.parse(body),
      response,
    };
  } catch {
    return {
      data: null,
      response: null,
    };
  } finally {
    cleanup();
  }
}

// node:http(s) instead of fetch. In dev, React sends the value of every
// awaited promise to the browser for its debug tools, and a fetch Response
// carries the request URL, token included. This promise only resolves to the
// status, the headers without the token and the body.
function getWordPress(url, { headers, signal }, redirects = 3) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "http:" ? http : https;
    const request = client.get(url, { headers, signal }, (response) => {
      const status = response.statusCode ?? 0;
      const location = response.headers.location;

      if (status >= 300 && status < 400 && location && redirects > 0) {
        response.resume();
        resolve(
          getWordPress(new URL(location, url), { headers, signal }, redirects - 1),
        );
        return;
      }

      const chunks = [];

      response.on("data", (chunk) => chunks.push(chunk));
      response.on("error", reject);
      response.on("end", () => {
        resolve({
          ok: status >= 200 && status < 300,
          status,
          headers: withoutToken(response.headers),
          body: Buffer.concat(chunks).toString("utf8"),
        });
      });
    });

    request.on("error", reject);
  });
}

// WordPress copies the request URL into the Link header.
function withoutToken(rawHeaders) {
  const headers = new Headers();

  Object.entries(rawHeaders).forEach(([name, value]) => {
    [].concat(value).forEach((item) => {
      if (!WORDPRESS_DATA_TOKEN || !String(item).includes(WORDPRESS_DATA_TOKEN)) {
        headers.append(name, String(item));
      }
    });
  });

  return headers;
}
