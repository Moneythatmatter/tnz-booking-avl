"use client";

import { useEffect, useState } from "react";

const QUERY = "(min-width: 768px)";

/** `true` when viewport is md breakpoint or wider (Tailwind `md`). */
export function useMinMd(): boolean {
  const [minMd, setMinMd] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const sync = () => setMinMd(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return minMd;
}