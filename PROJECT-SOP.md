# Project SOP - EquityPandit Website

## 1. Purpose

This SOP defines the standard process for setting up, developing, reviewing and handing off the EquityPandit Next.js website project.

The goal is to keep routes, SEO metadata, access rules, UI layout, market data pages and review checks consistent across the full project.

## 2. Project Overview

- Project folder: `ep.com-website`
- Framework: Next.js App Router
- UI stack: React, Bootstrap, lucide-react icons
- State stack: Redux Toolkit and React Redux
- Main route source: `lib/routes.js`
- SEO metadata helper: `app/route-metadata.js`
- Shared page shell: `components/bootstrap-page-shell.jsx`
- Access logic: `lib/access.js`
- Public API modules:
  - `app/api/indices/`
  - `app/api/screeners/`
  - `app/api/stocks/`
  - `app/api/ipo/`
  - `app/api/news/`
  - `app/api/fii-dii/`

## 3. Roles And Responsibilities

Developer:

- Implement pages, components, route data and API changes.
- Follow the route, SEO, accessibility and browser inspection requirements.
- Run local checks before handoff.

Reviewer:

- Confirm route behavior, SEO tags, responsive layout and console cleanliness.
- Verify public, login and premium access behavior.
- Reject work that leaves browser console output, broken routes or missing SEO metadata.

Content/SEO owner:

- Provide final page titles, descriptions, keywords and visible content intent.
- Confirm canonical URL and indexing requirements.

## 4. Local Setup

1. Open the project directory:

```powershell
cd C:\Users\Admin\Desktop\ep-com\ep.com-website
```

2. Install dependencies:

```powershell
npm install
```

3. Start development server:

```powershell
npm run dev
```

4. If stale build files cause issues, use a clean dev start:

```powershell
npm run dev:clean
```

5. Build production output:

```powershell
npm run build
```

## 5. Folder Structure Standards

Route groups:

- `app/(public)/` for pages open to all visitors.
- `app/(auth)/` for pages requiring login.
- `app/(premium)/` for pages requiring login and active premium subscription.

Shared app files:

- `app/layout.jsx` contains global layout, header, footer, providers and navigation.
- `app/page.jsx` contains the home page.
- `app/sitemap.js` generates sitemap entries from known routes.
- `app/robots.js` controls crawler rules.
- `app/static-route-page.jsx` renders generic route-driven pages.

Shared components:

- Keep reusable UI in `components/`.
- Keep common shared pieces in `components/common/` when they are site-wide.
- Use `BootstrapPageShell` for normal content pages.

Libraries:

- Keep route definitions, access helpers and data helpers in `lib/`.
- Keep domain API services in `lib/services/`, grouped by data module such as `indices`, `screeners`, `stocks`, `ipo`, `news`, `fii-dii`, `predictions`, `derivatives` and `partners`.
- Keep upstream client helpers in `lib/services/clients/`.
- Keep page-specific API composition in `lib/page-data/`, not inside domain services.

## 6. Route Creation SOP

1. Decide the access level:

- `public`: open to everyone.
- `login`: requires authenticated user.
- `premium`: requires authenticated user and subscription.

2. Add or update route data in `lib/routes.js`.

Each static route must include:

- `path`
- `title`
- `description`
- `group`
- `access`
- `keywords`
- `noIndex: true` when the page should not be indexed

3. Add the page file in the correct route group.

Use `StaticRoutePage` for normal route-driven pages:

```jsx
import { StaticRoutePage } from "../../static-route-page";
import { createRouteMetadata } from "../../route-metadata";

export const metadata = createRouteMetadata("/example-page");
export const dynamic = "force-static";
export const revalidate = 3600;

export default function ExamplePage() {
  return <StaticRoutePage path="/example-page" />;
}
```

4. Use the correct relative import path based on folder depth.

5. For dynamic routes, update `resolveRoute()` in `lib/routes.js`.

6. Add example dynamic paths to `getAllKnownPaths()` when the route should appear in the sitemap.

7. Add navigation links in `app/layout.jsx` only when the page should be discoverable from the main menu or footer.

## 7. SEO SOP

1. Store standard route SEO data in `lib/routes.js`.

2. Generate page metadata with `createRouteMetadata(path)` from `app/route-metadata.js`.

3. Confirm every indexed page has:

- Unique title.
- Unique description.
- Relevant keywords.
- Correct canonical path.
- Open Graph data.
- Twitter card data.
- Correct robots index/follow behavior.

4. Keep private user pages and other non-public pages `noIndex` when required.

5. Confirm public indexed pages are included by `app/sitemap.js`.

6. Confirm blocked or private pages follow rules in `app/robots.js`.

7. Add structured data only when it matches visible page content.

8. Do not add hidden keyword stuffing.

## 8. UI And Component SOP

1. Use the existing Bootstrap-based layout and CSS conventions.

2. Normal content pages must use:

```jsx
<BootstrapPageShell>
  {children}
</BootstrapPageShell>
```

3. Do not add another layout-only `section` inside `BootstrapPageShell`.

4. Use lucide-react icons for common UI actions when an icon is available.

5. Keep one visible `h1` per page.

6. Tables must be responsive when wide.

7. Images must use meaningful `alt` text unless decorative.

8. Buttons and links must have accessible labels and visible or screen-reader text.

9. Test mobile and desktop layout before handoff.

## 9. Access Control SOP

1. Define the route access level in `lib/routes.js`.

2. Use `lib/access.js` helpers for access checks:

- `ACCESS_LEVELS`
- `getDemoViewer()`
- `canViewAccess(access, viewer)`
- `getAccessLabel(access)`

3. Current access behavior is demo-based.

4. When backend authentication is ready, replace `getDemoViewer()` with real session and subscription data.

5. Premium content must not expose restricted data in public-only sections.

## 10. API And Data SOP

1. Keep API routes under `app/api/`.

2. Keep reusable fetch/service logic in `lib/services/`.

3. API responses must use stable shapes expected by client components.

4. Avoid browser console data dumps.

5. Handle loading, empty, error and success states in client UI.

6. Do not expose secrets in client-side code.

7. Add caching or revalidation rules intentionally for market data pages.

## 11. Browser Inspection SOP

Before review, inspect the page in browser developer tools.

Console tab must contain:

- No errors.
- No warnings.
- No logs.
- No info messages.
- No debug output.
- No React warnings.
- No hydration warnings.
- No duplicate key warnings.

Network tab must confirm:

- Page returns HTTP `200`.
- API calls return expected status.
- No unexpected `404`, `500` or blocked requests.
- Images, CSS and JavaScript load correctly.

Elements tab must confirm:

- One visible `h1`.
- Correct shared layout.
- No invalid nesting.
- Responsive tables where needed.
- Meaningful image alt text.

Responsive widths to check:

- 375px mobile.
- 768px tablet.
- 1024px desktop.
- 1366px desktop.

## 12. Code Quality Checks

Run before handoff:

```powershell
rg "console\.|debugger" app components lib pages
```

Expected result: no debug statements.

Run a production build:

```powershell
npm run build
```

If `.next/trace` is locked, stop the running Next.js or Node process, then run:

```powershell
npm run build:clean
```

## 13. Handoff Checklist

Before sending work for review, confirm:

- Page route exists and returns `200`.
- Route is listed in `lib/routes.js`.
- Page exports metadata where required.
- Canonical URL is correct.
- Sitemap includes indexed public routes.
- Private routes are noindex when required.
- Page uses `BootstrapPageShell` where applicable.
- Browser console is clean.
- Network tab has no unexpected failures.
- Layout works at mobile, tablet and desktop widths.
- Tables and lists use stable unique React keys.
- No hidden keyword stuffing or duplicate SEO content.
- `npm run build` passes.

## 14. Change Management

1. Keep changes scoped to the requested feature, page or bug.

2. Do not remove unrelated code or user changes.

3. Update documentation when a workflow, route pattern or access rule changes.

4. Record any known limitations in the handoff note.

5. Do not ship with temporary debug output.

## 15. Deployment Handoff SOP

Before deployment:

1. Confirm production build passes.

2. Confirm the browser inspection checklist passes on key changed pages.

3. Confirm sitemap and robots behavior.

4. Confirm access behavior for public, login and premium routes.

5. Confirm any API endpoints used by changed pages are healthy.

6. Provide the reviewer with:

- Changed route list.
- Changed files summary.
- Build result.
- Any data/API dependencies.
- Any known risks or follow-up items.

## 16. Related Project Docs

- `SEO-WORKFLOW.md`
- `ROUTE-ACCESS-STRUCTURE.md`
- `INSPECTION-CHECKLIST.md`
