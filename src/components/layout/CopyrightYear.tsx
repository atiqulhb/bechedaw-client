"use client";

import { useEffect, useState } from "react";

/**
 * Renders the current year after mount so the prerendered shell stays stable.
 */
export function CopyrightYear() {
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return <>{year ?? ""}</>;
}
