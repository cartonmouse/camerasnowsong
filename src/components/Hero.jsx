import { useLayoutEffect, useRef, useState } from "react";
import { inlinePreviews } from "virtual:photo-previews";
import Icon from "./Icon.jsx";
import PhotoImage from "./PhotoImage.jsx";
import { getHeroCaption } from "../lib/heroCaption.js";
import { albumUrl } from "../lib/routes.js";
import useSwipe from "../lib/useSwipe.js";
import { useIdlePhoto } from "../lib/imageLoading.js";

const focus = {
  "photo-bb8c9faa0d": "50% 50%",
  "photo-e60630339f": "33% 13%",
  "photo-56cfc34e16": "50% 35%",
  "photo-a851814559": "38% 52%",
  "photo-0dd9e963cd": "63% 71%"
};
const coverWidth = { "photo-e60630339f": "58%", "photo-56cfc34e16": "64%" };

export default function Hero({ photos, onSelect }) {
  const frame = useRef(null);
  const [requested, setRequested] = useState(0);
  const [slide, setSlide] = useState({ index: 0, previous: null, ready: false });
  const { index } = slide;
  const total = photos.length;
  const photo = photos[index];
  const { title, location } = getHeroCaption(photo);
  const album = photo.album || photo.category;
  const previous = () => setRequested(i => (i + total - 1) % total);
  const next = () => setRequested(i => (i + 1) % total);
  const swipe = useSwipe(previous, next);
  useIdlePhoto(total > 1 && slide.ready && requested === index && photos[(index + 1) % total].src, frame);

  function reveal(i) {
    if (i !== requested) return;
    setSlide(current => ({
      index: i, previous: current.index === i ? current.previous : current.index, ready: true
    }));
  }

  // 有内嵌图时，即使新封面的网络请求一直挂起，也能翻页并同步图注。
  useLayoutEffect(() => {
    if (requested === index) return;
    if (requested === slide.previous) reveal(requested);
    else if (inlinePreviews[photos[requested].id]) {
      setSlide({ index: requested, previous: index, ready: false });
    }
  }, [requested, index, slide.previous, photos]);

  return (
    <section className="hero" aria-label="封面作品" aria-roledescription="轮播图" {...swipe}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") previous();
        if (event.key === "ArrowRight") next();
      }}>
      <button ref={frame} className="hero-frame" onClick={() => onSelect(photo, photos)} aria-label={`查看大图，${title}`}>
        {photos.map((item, i) => (i === index || i === requested || i === slide.previous) && (
          <span key={item.id} className={i === index ? "slide current" : "slide"}
            style={{ "--position": focus[item.id], "--cover-width": coverWidth[item.id] }}>
            <PhotoImage photo={item} eager decorative onReady={() => reveal(i)} />
          </span>
        ))}
      </button>
      <div className="hero-copy">
        <div className="kicker">
          <Icon name="film" /><span className="cover-label">精选封面</span>
          {total > 1 && <span className="counter" role="img" aria-label={`第 ${index + 1} 张，共 ${total} 张`}>
            {String(index + 1).padStart(2, "0")}
            <span className="track"><span style={{ width: (index + 1) / total * 100 + "%" }} /></span>
            {String(total).padStart(2, "0")}
          </span>}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <h1>{title}</h1>
          <p>{[location || photo.albumTitle, photo.year].filter(Boolean).join("　/　")}</p>
        </div>
        <div className="hero-meta">
          {album && <a className="primary" href={albumUrl(album)}>查看相册<Icon name="diagonal" /></a>}
          {total > 1 && <div className="hero-controls">
            <button className="round-button" onClick={previous} aria-label="上一张封面"><Icon name="previous" /></button>
            <button className="round-button" onClick={next} aria-label="下一张封面"><Icon name="next" /></button>
          </div>}
        </div>
      </div>
    </section>
  );
}
