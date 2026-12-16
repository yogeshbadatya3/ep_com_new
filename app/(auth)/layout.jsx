import { getServerSession } from "../../lib/auth/server-session";
import { ProfileAccessFallback } from "../../components/auth/ProfileAccessFallback";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AuthLayout({ children }) {
  const session = await getServerSession();

  if (!session) {
    return <ProfileAccessFallback />;
  }

  return children;
}
