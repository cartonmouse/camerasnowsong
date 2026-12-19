import { useLayoutEffect, useRef, useState } from "react";
import { favoritesEnabled } from "../lib/features.js";
import { getHeroCaption } from "../lib/heroCaption.js";
import { layoutRows } from "../lib/layout.js";
import { FavoriteButton } from "./Favorites.jsx";
import PhotoImage from "./PhotoImage.jsx";
import Icon from "./Icon.jsx";

export function Density({ compact, onCompact }) {
  return (
    <div className="density" role="group" aria-label="布局">
      {["大图", "小图"].map((label, i) => (
        <button key={label} className="icon-button" aria-label={label} title={label}
          aria-pressed={compact === Boolean(i)} onClick={() => onCompact(Boolean(i))}>
          <Icon name={i ? "compact" : "grid"} />
        </button>
      ))}
    </div>
  );
}

export default function PhotoGrid({ photos, compact = false, onSelect }) {
  const grid = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = grid.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    setWidth(element.clientWidth);
    observer.observe(element);
    return () => observer.disconnect();
  }, [photos.length]);

  const narrow = width > 0 && width < 560;
  const paired = narrow && compact && photos.length > 1;

  // 让浏览器按原顺序把下一张照片放入较短的一列。卡片高度包含原比例图片、图注和间距。
  useLayoutEffect(() => {
    if (!paired) return;
    const element = grid.current;
    const step = 4;
    const cards = Array.from(element.children);
    function setRows(card, height) {
      const rows = String(Math.ceil(height / step));
      if (card.style.getPropertyValue("--rows") !== rows) card.style.setProperty("--rows", rows);
    }

    // 首帧绘制前先批量读高度，再统一写入行数，避免等首次观察回调时卡片挤在一起。
    const heights = cards.map(card => card.getBoundingClientRect().height);
    element.style.gridAutoRows = step + "px";
    cards.forEach((card, index) => setRows(card, heights[index]));

    const observer = new ResizeObserver(entries => {
      for (const { target, borderBoxSize } of entries) {
        setRows(target, borderBoxSize?.[0]?.blockSize ?? target.getBoundingClientRect().height);
      }
    });
    for (const card of cards) observer.observe(card, { box: "border-box" });
    return () => {
      observer.disconnect();
      element.style.removeProperty("grid-auto-rows");
    };
  }, [paired, photos]);

  if (!photos.length) {
    return <p className="empty-state">目前还没有照片。<a href="#/portfolio">浏览相册</a></p>;
  }

  // 等首次测量完成再分组，避免同一组缩略图先后按两种尺寸加载。
  if (!width) return <div ref={grid} className="photo-grid" />;

  function renderPhoto(photo) {
    const { title, location } = getHeroCaption(photo);
    const label = location || (title.startsWith(photo.albumTitle) ? photo.topics?.[0] : photo.albumTitle);
    const caption = [label, photo.year].filter(Boolean).join(" · ");
    return (
      <div className="photo-item" key={photo.id}
        style={photos.length === 1 && photo.height ? { "--single-width": (photo.width / photo.height) * 68 + "svh" } : undefined}>
        <button className="photo-card" onClick={() => onSelect(photo, photos)}
          aria-label={`查看照片，${title} ${caption}`}>
          <PhotoImage photo={photo} variant="thumb" sizes="auto" decorative />
          <span className="photo-meta">
            <strong title={title}>{title}</strong>
            <small title={caption}>
              {label && photo.year && <span>{label} · </span>}{photo.year || label}
            </small>
          </span>
        </button>
        {favoritesEnabled && <FavoriteButton photo={photo} />}
      </div>
    );
  }

  if (narrow) {
    return (
      <div ref={grid} className={paired ? "photo-grid paired" : "photo-grid"}>
        {photos.map(renderPhoto)}
      </div>
    );
  }

  return (
    <div ref={grid} className={compact ? "photo-grid compact" : "photo-grid"}>
      {layoutRows(photos, width, compact).map(({ row, columns, fraction }) => (
        <div className="photo-row" key={row[0].id} style={{ gridTemplateColumns: columns, "--row-fraction": fraction }}>
          {row.map(renderPhoto)}
        </div>
      ))}
    </div>
  );
}
