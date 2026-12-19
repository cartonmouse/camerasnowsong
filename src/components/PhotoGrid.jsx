import { useLayoutEffect, useRef, useState } from "react";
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

  if (!photos.length) {
    return <p className="empty-state">目前还没有照片。<a href="#/portfolio">浏览相册</a></p>;
  }

  return (
    <div ref={grid} className={compact ? "photo-grid compact" : "photo-grid"}>
      {layoutRows(photos, width, compact).map(({ row, columns, fraction }) => (
        <div className="photo-row" key={row[0].id} style={{ gridTemplateColumns: columns, "--row-fraction": fraction }}>
          {row.map(photo => {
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
                <FavoriteButton photo={photo} />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
