import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { inlinePreviews } from "virtual:photo-previews";
import { favoritesEnabled } from "../lib/features.js";
import { FavoriteButton } from "./Favorites.jsx";
import Icon from "./Icon.jsx";
import { assetUrl, previewFor, useIdlePhoto } from "../lib/imageLoading.js";
import { getLightboxNavigation } from "../lib/lightbox.js";
import { getHeroCaption, albumNote, photoAlt } from "../lib/heroCaption.js";
import { albumUrl } from "../lib/routes.js";
import useSwipe from "../lib/useSwipe.js";

function ViewerPhoto({ photo, next }) {
  const image = useRef(null);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const full = assetUrl(photo.src);
  const cached = previewFor(photo);
  const preview = (cached !== new URL(full, document.baseURI).href && cached) || inlinePreviews[photo.id];
  const failed = status === "error";
  useIdlePhoto(status === "ready" && next?.src, image);

  // 浏览器在网络无响应时可能很久才触发 error，先给出重试入口，仍允许原请求完成。
  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => setStatus("slow"), 8000);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <>
      {status !== "ready" && (preview || (failed && photo.thumb)) && (
        <img className="viewer-preview" src={preview || assetUrl(photo.thumb)} alt="" />
      )}
      {(failed || status === "slow") && (
        <button type="button" className="viewer-retry" onClick={() => {
          setAttempt(value => value + 1);
          setStatus("loading");
        }}>
          {failed ? "高清图加载失败，点击重试" : "高清图仍在加载，点击重试"}
        </button>
      )}
      {!failed && (
        <img key={attempt} ref={image} src={attempt ? full + "?retry=" + attempt : full}
          width={photo.width} height={photo.height}
          alt={photoAlt(photo)} fetchPriority="high" decoding="async" draggable="false"
          style={{ visibility: status === "ready" ? "visible" : "hidden" }}
          onLoad={async event => {
            const node = event.currentTarget;
            await node.decode?.().catch(() => {});
            if (image.current === node) setStatus("ready");
          }}
          onError={() => setStatus("error")} />
      )}
    </>
  );
}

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
        {favoritesEnabled && <FavoriteButton photo={photo} />}
        <button className="icon-button" aria-label="关闭大图" title="关闭大图" onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="lightbox-panel" {...swipe} onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}>
        <ViewerPhoto key={photo.id} photo={photo} next={total > 1 ? next : null} />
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
