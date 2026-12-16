import { createRouteMetadata } from "../route-metadata";

// The login page is a client component, so its metadata (title, canonical and
// noindex from lib/routes.js) is set here.
export const metadata = createRouteMetadata("/login");

export default function LoginLayout({ children }) {
  return children;
}
