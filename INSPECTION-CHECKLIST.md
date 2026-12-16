# Browser Inspection Checklist

Use this checklist before sending any page for review. The page can be rejected
if anything is printed in browser Inspect tools.

## 1. Console Tab

Open browser Inspect, then open the Console tab.

The Console must be completely clean:

- No errors.
- No warnings.
- No logs.
- No info messages.
- No debug output.
- No API data dumps.
- No React warnings.
- No hydration warnings.
- No duplicate key warnings.

Search the code before review:

```powershell
rg "console\.|debugger" app components lib pages
```

Remove every `console.log`, `console.warn`, `console.error`, `console.info`,
`console.debug`, and `debugger`.

## 2. Common React Warning Fixes

Check for these issues if Console is not clean:

- Duplicate React keys in `.map()`.
- Invalid HTML nesting.
- Client/server hydration mismatch.
- Missing required props.
- Invalid DOM attributes.
- Browser-only code running before mount.
- Bad `localStorage` parsing.
- `NaN`, `undefined`, or `null` rendering in UI.

## 3. Network Tab

Open Inspect, then open the Network tab.

Reload the page and confirm:

- Main page returns `200`.
- API calls return expected status.
- No failed `404`, `500`, or blocked requests.
- Images, CSS and JS load correctly.
- No request is repeatedly failing.

## 4. Elements Tab

Open Inspect, then open the Elements tab.

Check:

- Page starts with the shared `BootstrapPageShell` layout.
- No duplicate layout-only `section` inside `BootstrapPageShell`.
- Only one visible `h1`.
- Tables are inside responsive wrappers when wide.
- Images have correct `alt` text when meaningful.
- Buttons and links are not empty.

## 5. Responsive Check

Use browser device toolbar.

Check these widths:

- 375px mobile.
- 768px tablet.
- 1024px desktop.
- 1366px desktop.

Confirm:

- Header menu works on mobile.
- No horizontal page overflow.
- Text does not overlap.
- Tables scroll horizontally when needed.
- Buttons and tabs fit.
- Charts do not show `NaN`.

## 6. SEO Check

Inspect page source or Elements head tag.

Confirm:

- Title is correct.
- Description is correct.
- Canonical URL is correct.
- Open Graph tags are present.
- Robots rules match page type.
- Structured data JSON is valid.

Route SEO data should come from `lib/routes.js` and `app/route-metadata.js`
unless the page has a custom SEO requirement.

## 7. Final Review Rule

Before handoff, refresh the page with Inspect open.

The page is ready only if:

- Console has no output.
- Network has no unexpected failed requests.
- Page layout is responsive.
- SEO tags are correct.
- Page returns HTTP `200`.
