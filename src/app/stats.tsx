"use client";
import { useEffect } from "react";

export function Stats() {
  useEffect(() => {
    function count(event: string) {
      void fetch("/api/stats", {
        method: "POST",
        headers: { "X-Kattkoll-Event": event },
        keepalive: true,
        referrerPolicy: "no-referrer",
        credentials: "omit",
      }).catch(() => {});
    }
    count("page:" + location.pathname);
    function click(e: MouseEvent) {
      const slot =
        e.target instanceof Element &&
        e.target.closest<HTMLElement>("a[data-sponsor]")?.dataset.sponsor;
      if (slot && (e.button === 0 || e.button === 1)) count("click:" + slot);
    }
    document.addEventListener("click", click);
    document.addEventListener("auxclick", click);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("auxclick", click);
    };
  }, []);
  return null;
}
