import { useSyncExternalStore } from "react";

export const robotFleetPages = [
  { name: "Dashboard", path: "/dashboard" },
  { name: "Robots", path: "/robots" },
  { name: "Missions", path: "/missions" },
  { name: "Live Map", path: "/map" },
  { name: "Maintenance", path: "/maintenance" },
  { name: "Alerts", path: "/alerts" },
  { name: "Settings", path: "/settings" },
] as const;

function subscribe(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

export function readRobotFleetRoute(hash: string) {
  const url = new URL(hash.replace(/^#/, "") || "/", "https://bricklane.local");
  const mount =
    url.pathname.match(/^\/(?:templates|template-preview)\/robot-fleet(?=\/|$)/)?.[0] ?? "";
  const path = url.pathname.slice(mount.length).replace(/\/$/, "") || "/dashboard";

  function href(destination: string) {
    const next = new URL(destination, url);
    for (const key of ["preset", "theme"]) {
      const value = url.searchParams.get(key);
      if (value !== null) next.searchParams.set(key, value);
    }
    return `#${mount}${next.pathname}${next.search}`;
  }

  return { path, query: url.searchParams, href, isSignIn: path === "/sign-in" };
}

export function useRobotFleetRoute() {
  const hash = useSyncExternalStore(
    subscribe,
    () => location.hash,
    () => "",
  );
  return readRobotFleetRoute(hash);
}
