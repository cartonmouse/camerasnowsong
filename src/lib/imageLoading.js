import { useEffect } from "react";

export function assetUrl(path) {
  return path?.startsWith("/") ? import.meta.env.BASE_URL + path.slice(1) : path;
}

function canPrefetch() {
  const network = navigator.connection;
  return !document.hidden && !network?.saveData && !["slow-2g", "2g"].includes(network?.effectiveType);
}

// 所有列表共用可见区和邻近区观察器。滚动时只预取前方两张。
const waiting = new Map();
let visible;
let nearby;
let lastScroll = 0;

function show(node) {
  const load = waiting.get(node);
  if (!load) return;
  unwatch(node);
  load();
}

function unwatch(node) {
  waiting.delete(node);
  visible?.unobserve(node);
  nearby?.unobserve(node);
  if (!waiting.size) {
    visible?.disconnect();
    nearby?.disconnect();
    visible = nearby = null;
  }
}

export function observeCard(node, load) {
  if (!window.IntersectionObserver) {
    load();
    return;
  }
  if (!visible) {
    lastScroll = window.scrollY;
    visible = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) show(entry.target);
    });
    nearby = new IntersectionObserver(entries => {
      const delta = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (!delta || !canPrefetch()) return;
      const ahead = entries.filter(({ target, isIntersecting, boundingClientRect: rect }) =>
        waiting.has(target) && isIntersecting && (delta > 0 ? rect.top >= innerHeight : rect.bottom <= 0));
      if (delta < 0) ahead.reverse();
      for (const entry of ahead.slice(0, 2)) show(entry.target);
    }, { rootMargin: "240px 0px" });
  }
  waiting.set(node, load);
  visible.observe(node);
  nearby.observe(node);
  return () => unwatch(node);
}

// 只保存浏览器实际选中的地址，大图数据由浏览器自身缓存。
const previews = new Map();

export function rememberPreview(photo, img) {
  previews.set(photo.src, img.currentSrc);
}

export function previewFor(photo) {
  return previews.get(photo.src);
}

export function useIdlePhoto(path, container) {
  useEffect(() => {
    if (!path || !window.requestIdleCallback || !canPrefetch()) return;
    let pending;
    let idle;
    const timer = setTimeout(() => {
      idle = requestIdleCallback(() => {
        const element = container.current;
        if (!element || !canPrefetch() || element.getBoundingClientRect().bottom <= 0) return;
        if (!element.closest("dialog")) {
          if (document.querySelector("dialog[open]")) return;
          const cards = document.querySelectorAll(".photo-card img[src]");
          if (Array.from(cards).some(img => !img.complete && img.getBoundingClientRect().top < innerHeight)) return;
        }
        pending = new Image();
        pending.fetchPriority = "low";
        pending.src = assetUrl(path);
      });
    }, 1200);
    return () => {
      clearTimeout(timer);
      if (idle !== undefined) cancelIdleCallback(idle);
      if (pending && !pending.complete) pending.removeAttribute("src");
    };
  }, [path, container]);
}
