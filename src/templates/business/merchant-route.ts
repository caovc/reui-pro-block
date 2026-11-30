import { useSyncExternalStore } from "react";

export const merchantAuthPath = "/auth";

export const merchantPages = {
  Home: "/home",
  "Sales & Margin": "/plan/sales-margin",
  Forecast: "/plan/forecast",
  Lines: "/assortment/lines",
  Mix: "/assortment/mix",
  "Open-to-Buy": "/buying/otb",
  Orders: "/buying/orders",
  Performance: "/stores/performance",
  "Store P&L": "/stores/pnl",
  Promo: "/promo",
  Settings: "/settings/profile",
} as const;

function subscribe(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

export function useMerchantRoute() {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  const url = new URL(hash.slice(1) || "/", "https://bricklane.local");
  const mount =
    url.pathname.match(/^\/(?:templates|template-preview)\/merchant(?=\/|$)/)?.[0] ?? "";
  const path = url.pathname.slice(mount.length).replace(/\/$/, "") || "/home";

  function href(destination: string) {
    const next = new URL(destination, url);
    for (const key of ["preset", "theme"]) {
      const value = url.searchParams.get(key);
      if (value !== null) next.searchParams.set(key, value);
    }
    return `#${mount}${next.pathname}${next.search}`;
  }
  return {
    path,
    isAuth: path === merchantAuthPath,
    isIndex: !url.pathname.slice(mount.length).replace(/\/$/, ""),
    query: url.searchParams,
    href,
  };
}
