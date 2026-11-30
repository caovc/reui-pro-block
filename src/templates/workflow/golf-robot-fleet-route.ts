import { useSyncExternalStore } from "react";

export const golfPages = {
  Dashboard: "/dashboard",
  "Tee sheet": "/tee-sheet",
  Members: "/members",
  Events: "/events",
  "Pro shop": "/shop",
  Requests: "/requests",
  Robots: "/robots",
  Course: "/course",
  Alerts: "/alerts",
  Settings: "/settings",
} as const;

export function readGolfRoute(hash: string) {
  const url = new URL(hash.replace(/^#/, "") || "/", "https://bricklane.local");
  const mount =
    url.pathname.match(/^\/(?:templates|template-preview)\/golf-robot-fleet(?=\/|$)/)?.[0] ?? "";
  const path = url.pathname.slice(mount.length).replace(/\/$/, "") || "/dashboard";
  function href(destination: string) {
    const next = new URL(destination, url);
    for (const key of ["preset", "theme"]) {
      const value = url.searchParams.get(key);
      if (value !== null) next.searchParams.set(key, value);
    }
    return `#${mount}${next.pathname}${next.search}`;
  }
  return { mount, path, query: url.searchParams, href };
}

function subscribe(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

export function useGolfRoute() {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  return readGolfRoute(hash);
}
