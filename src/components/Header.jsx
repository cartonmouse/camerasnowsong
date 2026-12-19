import { useEffect, useRef } from "react";
import { favoritesEnabled } from "../lib/features.js";
import Icon from "./Icon.jsx";
import { Signature } from "./Journal.jsx";

export default function Header({ page, view, query, onQuery }) {
  const input = useRef(null);
  const header = useRef(null);
  const gallery = page === "home" || view === "topic";

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      document.documentElement.style.setProperty("--header-height", entry.target.offsetHeight + "px");
    });
    observer.observe(header.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function shortcut(event) {
      if (event.key !== "/" || event.ctrlKey || event.altKey || event.metaKey || event.isComposing ||
          event.target.closest("input, textarea, select, [contenteditable], dialog")) return;
      event.preventDefault();
      if (!input.current.offsetWidth) {
        window.location.hash = "#/search";
      } else {
        input.current.focus();
        input.current.select();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  function clear() {
    onQuery("");
    input.current.focus();
  }

  return (
    <header className="site-header" ref={header}>
      <div className="shell masthead">
        <Signature />
        <nav aria-label="主导航">
          <a href="#/" aria-current={gallery ? "page" : undefined}>作品<span>图库</span></a>
          <a href="#/portfolio" aria-current={view === "album" ? "page" : undefined}>相册</a>
          <a href="#/about" aria-current={page === "about" ? "page" : undefined}>关于</a>
        </nav>
        <a className="open-search" href="#/search" aria-label="搜索作品"
          aria-current={page === "search" ? "page" : undefined}
          onClick={() => input.current.focus()}>
          <Icon name="search" />
        </a>
        <div className="search-field" role="search">
          <Icon name="search" />
          <input ref={input} type="search" value={query} autoComplete="off"
            aria-label="搜索作品、相册、题材或年份" placeholder="搜索作品、相册或年份" aria-keyshortcuts="/"
            onChange={event => onQuery(event.target.value)}
            onKeyDown={event => {
              if (event.key === "Escape" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                if (query) clear();
                else input.current.blur();
              }
            }} />
          {query ? <button className="icon-button" aria-label="清空搜索" onClick={clear}><Icon name="close" /></button>
            : <kbd aria-hidden="true">/</kbd>}
        </div>
        {favoritesEnabled && (
          <a className="saved-link" href="#/favorites" aria-label="我的收藏"
            aria-current={page === "favorites" ? "page" : undefined}>
            <Icon name="heart" /><span>我的收藏</span>
          </a>
        )}
      </div>
    </header>
  );
}
