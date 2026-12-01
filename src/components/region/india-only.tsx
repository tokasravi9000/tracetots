"use client";

import type { ReactNode } from "react";
import { showsHindi } from "@/lib/region";
import { useRegion } from "./use-region";

/**
 * Renders its children only for visitors in India (e.g. Hindi links). Server render
 * shows nothing, so cached pages stay the same for everyone.
 */
export function IndiaOnly({ children }: { children: ReactNode }) {
  return showsHindi(useRegion()) ? children : null;
}
