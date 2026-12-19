import { favoritesEnabled } from "./features.js";

export function albumUrl(id) {
  return "#/portfolio/album/" + encodeURIComponent(id);
}

export function readRoute(hash = window.location.hash) {
  const [, page, mode, value] = hash.split("/");
  if (page === "portfolio") {
    try {
      const filter = decodeURIComponent(value || "all");
      return { page, view: mode === "topic" ? "topic" : "album", filter };
    } catch {
      return { page, view: "album", filter: "all" };
    }
  }
  if (page === "favorites" && favoritesEnabled) return { page };
  return { page: ["about", "search"].includes(page) ? page : "home" };
}
