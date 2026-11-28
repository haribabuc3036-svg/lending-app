"use client";

import { useEffect } from "react";

export function ScrollToHash() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const node = document.querySelector(hash);
    if (node instanceof HTMLElement) node.scrollIntoView({ block: "start" });
  }, []);

  return null;
}
