"use client";

import { useEffect } from "react";

/** Switches the default paper to US Letter for US/Canada browsers. Runs once. */
export function useLocalPaper(set: (paper: "A4" | "LETTER") => void) {
  useEffect(() => {
    if (/-(US|CA)$/i.test(navigator.language)) set("LETTER");
  }, [set]);
}
