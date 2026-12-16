# Cache-free API performance changes

The homepage remains dynamic. No Redis or persistent API response cache was added.

- Public GET request manager for Accord, CMOTS, EP, EquityPandit, IPO and market movers. Identical concurrent requests with the same provider, URL, headers and timeout share an in-flight promise; completed results are immediately discarded. Custom-header provider calls are not shared. Auth and payment flows untouched. Existing Node fetch connection reuse retained.
- The homepage streams the header, market index links and a news placeholder while WordPress responds. The server renders the lead story with high image priority as soon as the feed arrives. Market sections that finish later reuse their original promises. Failed or empty sections can still retry during hydration.
- Weekly Outlook loads its sector list once near the viewport. This also defers the initial stock requests for three sectors. The dashboard and index strip skip automatic link prefetching.
- The custom stylesheet includes Bootstrap, so the layout loads it once. Firebase loads on Google sign-in or when a signed-in visitor opens the account menu.
- Share price: related stocks no longer block primary page rendering; streamed via Suspense with no new visible placeholder. Related stocks may appear later, causing layout movement; verify in browser.
- The two homepage feeds request five latest stories and four Must Reads. They fetch media URLs and categories in parallel by ID and skip unused tags and author data. Other WordPress views retain their existing embed behavior.
- Optional sanitized upstream timing logs: set API_REQUEST_METRICS=1 in server environment. No URL, tokens, headers or response bodies logged by this manager.

## Verification
`npm run build` and `node --test tests/*.test.mjs` passed on Node 24.22.0. The combined gzip size of unique JS and CSS files listed under `/layout` and `/page` in the local production manifest fell from 318,157 to 246,230 bytes. This excludes fonts, images and third-party scripts.

Local production tests used simulated providers with delays of 1,200 ms for posts, 500 ms for media, 300 ms for categories and 900 ms for tags. Two warm requests returned headers in 45–64 ms after the changes, compared with 2,193–2,194 ms before. The lead image markup arrived in 1,783–1,841 ms. These times depend on the simulated responses. Check that the deployed proxy forwards streamed HTML without buffering, then compare GTmetrix from the same location using live providers.

## Deployment gate
Run npm ci, npm run build, npm start in staging with existing environment variables. Compare rendered pages, API payloads, auth flows and SEO metadata against original. Measure TTFB/LCP/CLS, provider request counts, p95 and errors under realistic concurrent load. Do not deploy to production until regression tests pass. This is a targeted implementation, not a complete site-wide streaming migration or a guarantee of performance improvement.
