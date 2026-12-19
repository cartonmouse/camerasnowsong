import { useLayoutEffect, useRef, useState } from "react";
import { FavoriteButton } from "./Favorites.jsx";
import Icon from "./Icon.jsx";
import PhotoImage from "./PhotoImage.jsx";
import { getLightboxNavigation } from "../lib/lightbox.js";
import { getHeroCaption, albumNote } from "../lib/heroCaption.js";
import { albumUrl } from "../lib/routes.js";
import useSwipe from "../lib/useSwipe.js";

export default function PhotoLightbox({ photo: initial, photos, onClose }) {
  const dialog = useRef(null);
  const [photo, setPhoto] = useState(initial);
  const [details, setDetails] = useState(false);
  const { currentIndex, total, previous, next } = getLightboxNavigation(photos, photo);
  const { title, location } = getHeroCaption(photo);
  const subtitle = location || (!title.startsWith(photo.albumTitle) && photo.albumTitle);
  const description = photo.description || albumNote(photo.albumDescription, photo.albumTitle);
  const swipe = useSwipe(() => setPhoto(previous), () => setPhoto(next));
  const album = photo.album || photo.category;

  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog className="lightbox" ref={dialog} aria-label="查看大图" onCancel={onClose}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") setPhoto(previous);
        if (event.key === "ArrowRight") setPhoto(next);
      }}>
      <div className="viewer-tools">
        <Icon name="film" />
        <span className="viewer-count" aria-live="polite" aria-atomic="true">
          <span className="sr-only">{title}，</span>{String(currentIndex + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>
        <button className="icon-button" aria-label="照片信息" title="照片信息" aria-expanded={details}
          aria-controls="details" onClick={() => setDetails(!details)}><Icon name="info" /></button>
        <FavoriteButton photo={photo} />
        <button className="icon-button" aria-label="关闭大图" title="关闭大图" onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="lightbox-panel" {...swipe} onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}>
        <PhotoImage photo={photo} eager />
      </div>
      <div className="viewer-bar">
        {total > 1 && <button className="round-button" onClick={() => setPhoto(previous)}
          aria-label="上一张照片"><Icon name="left" /></button>}
        <div>
          <h2>{title}</h2>
          <p>{[subtitle, photo.year].filter(Boolean).join("　/　")}</p>
        </div>
        {total > 1 && <button className="round-button" onClick={() => setPhoto(next)}
          aria-label="下一张照片"><Icon name="right" /></button>}
      </div>
      <div id="details" className="lightbox-copy" hidden={!details} tabIndex={details ? 0 : undefined}
        role="region" aria-label="照片信息">
        {description && <p>{description}</p>}
        <div className="viewer-meta">
          {album && <a href={albumUrl(album)} onClick={onClose}>相册 · {photo.albumTitle || album}<Icon name="diagonal" /></a>}
          {photo.topics?.map(topic => <a href={"#/portfolio/topic/" + encodeURIComponent(topic)}
            key={topic} onClick={onClose}>{topic}</a>)}
          {photo.width && photo.height && <span>{photo.width} × {photo.height} px</span>}
        </div>
      </div>
    </dialog>
  );
}
