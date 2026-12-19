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
  return { page: ["about", "search", "favorites"].includes(page) ? page : "home" };
}
