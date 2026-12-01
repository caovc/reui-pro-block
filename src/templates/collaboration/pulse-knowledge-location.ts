function articleLocation() {
  const url = new URL(window.location.href);
  // The gallery routes through its hash. The downloaded app uses a normal URL.
  const route = url.hash.startsWith("#/") ? url.hash.split("?", 1)[0] : "";
  const params = route ? new URLSearchParams(url.hash.slice(route.length + 1)) : url.searchParams;
  return { url, route, params };
}

export function currentPulseArticle() {
  return articleLocation().params.get("article") ?? "";
}

export function pulseArticleHref(articleId: string) {
  const { url, route, params } = articleLocation();
  if (articleId) params.set("article", articleId);
  else params.delete("article");
  if (route) url.hash = params.size ? `${route}?${params}` : route;
  return url.href;
}
