"use client";

import { useEffect, useState } from "react";
import { HeaderAuthButton } from "./HeaderAuthButton";

export function HeaderAuthClientOnly() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return <HeaderAuthButton />;
}
