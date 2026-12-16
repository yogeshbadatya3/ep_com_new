import { notFound } from "next/navigation";
import { resolveRoute, routeToSlug } from "../lib/routes";
import UserProfile from "../components/UserProfile";

export function StaticRoutePage({ path }) {
  const route = resolveRoute(routeToSlug(path));

  if (!route) {
    notFound();
  }

  return <UserProfile />;
}
