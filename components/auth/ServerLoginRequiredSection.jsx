import { getServerSession } from "../../lib/auth/server-session";
import { LoginRequiredSection } from "./LoginRequiredSection";

export async function ServerLoginRequiredSection({
  centerLock = true,
  children,
  className = "",
  label = "Login required",
  message = "",
  preview = null,
}) {
  const session = await getServerSession();

  return (
    <LoginRequiredSection
      centerLock={centerLock}
      className={className}
      initiallyLoggedIn={Boolean(session)}
      label={label}
      message={message}
      preview={preview}
    >
      {children}
    </LoginRequiredSection>
  );
}
