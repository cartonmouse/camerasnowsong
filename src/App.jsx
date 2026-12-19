import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import PhotoLightbox from "./components/PhotoLightbox.jsx";
import Home from "./pages/Home.jsx";
import Portfolio from "./pages/Portfolio.jsx";
import About from "./pages/About.jsx";
import Search from "./pages/Search.jsx";
import Saved from "./pages/Saved.jsx";
import { FavoritesProvider } from "./components/Favorites.jsx";
import { favoritesEnabled } from "./lib/features.js";
import { readRoute } from "./lib/routes.js";

const titles = { home: "个人摄影作品集", portfolio: "作品", about: "关于", search: "搜索作品", favorites: "我的收藏" };

export default function App({ photos }) {
  const [route, setRoute] = useState(readRoute);
  const [lightbox, setLightbox] = useState(null);
  const [query, setQuery] = useState("");
  const [compact, setCompact] = useState(true);
  const previous = useRef(null);
  const { page, filter, view } = route;

  function search(value) {
    setQuery(value);
    if (page !== "search") window.location.hash = "#/search";
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    function navigate() {
      setLightbox(null);
      const destination = readRoute();
      if (destination.page !== "search") setQuery("");
      setRoute(destination);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  useLayoutEffect(() => {
    const label = filter && filter !== "all" ? filter : titles[page];
    document.title = page === "home" ? "镜头手记 · 个人摄影作品集" : label + " · 镜头手记";
    const last = previous.current;
    previous.current = route;
    if (last === route) return;
    if (page === "search") document.querySelector("input[type=search]")?.focus({ preventScroll: true });
    if (!last) return;
    if (page === "portfolio" && last.page === page) {
      if (view === "album" && last.view === view && filter === "all") {
        const card = Array.from(document.querySelectorAll(".album-card")).find(link => link.dataset.album === last.filter);
        if (card) {
          card.focus({ preventScroll: true });
          card.scrollIntoView({ block: "nearest" });
          return;
        }
      }
    }
    window.scrollTo(0, 0);
    if (page !== "search") document.querySelector("main")?.focus({ preventScroll: true });
  }, [route, page, filter, view]);

  function openLightbox(photo, context) {
    setLightbox({ photo, photos: context });
  }

  const gallery = { photos, onSelectPhoto: openLightbox, compact, onCompact: setCompact };

  const content = (
    <>
      <a className="skip-link" href="#content" onClick={event => {
        event.preventDefault();
        document.querySelector("main")?.focus();
      }}>跳到正文</a>
      <Header page={page} view={view} query={query} onQuery={search} />
      {(page === "home" || view === "topic") && <Home {...gallery} filter={filter} />}
      {view === "album" && <Portfolio {...gallery} filter={filter} />}
      {favoritesEnabled && page === "favorites" && <Saved {...gallery} />}
      {page === "about" && <About photos={photos} />}
      {page === "search" && <Search {...gallery} query={query} onQuery={search} />}
      <Footer />
      {lightbox && <PhotoLightbox {...lightbox} onClose={() => setLightbox(null)} />}
    </>
  );
  return favoritesEnabled ? <FavoritesProvider>{content}</FavoritesProvider> : content;
}
