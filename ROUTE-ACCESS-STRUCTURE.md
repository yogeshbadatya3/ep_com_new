# Route Access Structure

The app is organized into three Next.js route groups. Route group folder names
use parentheses, so they organize files without changing URLs.

```txt
app/
  (public)/    pages anyone can open
  (auth)/      pages that require login
  (premium)/   pages that require login plus premium subscription
```

## Public

Public routes can be opened by every visitor.

Examples:

```txt
app/(public)/market-today/page.jsx      -> /market-today
app/(public)/screener/page.jsx          -> /screener
app/(public)/latest-news/page.jsx       -> /latest-news
```

Public pages can still include locked sections. For example, a public stock
page can show basic data to everyone, then show login-only or premium-only
cards lower on the page.

## Auth

Auth routes require an authenticated user.

Examples:

```txt
app/(auth)/user/profile/page.jsx        -> /user/profile
app/(auth)/user/watchlist/page.jsx      -> /user/watchlist
app/(auth)/user/portfolio/page.jsx      -> /user/portfolio
```

## Premium

Premium routes require login and an active premium subscription.

Examples:

```txt
app/(premium)/ask-the-analyst/page.jsx  -> /ask-the-analyst
app/(premium)/prediction/page.jsx       -> /prediction
app/(premium)/weekly-outlook/page.jsx   -> /weekly-outlook
```

## Access Config

Access levels are stored in route data:

```js
access: "public"
access: "login"
access: "premium"
```

The current demo viewer is defined in `lib/access.js`. Replace that demo logic
with real auth/session/subscription data when backend auth is ready.
