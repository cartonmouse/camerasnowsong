import { useLayoutEffect, useRef, useState } from "react";
import previews, { inlinePreviews } from "virtual:photo-previews";
import { photoAlt } from "../lib/heroCaption.js";
import { assetUrl, observeCard, rememberPreview } from "../lib/imageLoading.js";

export default function PhotoImage({ photo, variant = "full", eager = false, decorative = false, sizes, onReady }) {
  const image = useRef(null);
  const small = variant !== "full" && photo.thumb;
  const [visible, setVisible] = useState(!small);
  const [fallback, setFallback] = useState(null);
  const thumb = assetUrl(photo.thumb);
  const full = assetUrl(photo.src);
  const medium = previews[photo.id];
  const preview = inlinePreviews[photo.id];
  const src = small ? thumb : full;
  const width = small ? photo.thumbWidth : photo.width;
  const height = small ? photo.thumbHeight : photo.height;

  useLayoutEffect(() => {
    if (!visible && image.current) return observeCard(image.current, () => setVisible(true));
  }, [visible]);

  function tryAlternative(event) {
    const failed = event.currentTarget.currentSrc || event.currentTarget.src;
    // 首次失败优先换用小文件。两次网络请求都失败时仍保留内嵌照片。
    const alternative = !fallback && [thumb, medium?.src, full].find(url =>
      url && new URL(url, document.baseURI).href !== failed);
    const next = alternative || (fallback !== preview && preview);
    setFallback(next || "error");
    if (!next) onReady?.();
  }

  if (!src || fallback === "error") {
    return (
      <span className="image-error" style={{ aspectRatio: width && height ? width / height : 1.5 }}
        onClick={event => {
          event.preventDefault();
          event.stopPropagation();
          setFallback(null);
        }}>
        {photoAlt(photo)} · 加载失败，点击重试
      </span>
    );
  }

  // 相册会裁切成 3:2，保留原来的两档选图，避免细节在裁切放大后变软。
  const middle = variant === "thumb" && medium;
  const candidates = visible && small && !fallback && sizes && photo.thumbWidth && photo.width
    ? [`${thumb} ${photo.thumbWidth}w`, middle && `${middle.src} ${middle.width}w`, `${full} ${photo.width}w`]
      .filter(Boolean).join(", ")
    : undefined;

  return (
    <img ref={image} src={visible ? fallback || src : undefined} alt={decorative ? "" : photoAlt(photo)}
      style={preview && fallback !== preview ? {
        backgroundImage: `url("${preview}")`, backgroundSize: "cover", backgroundPosition: "var(--position, 50% 35%)"
      } : undefined}
      width={width || undefined} height={height || undefined}
      srcSet={candidates} sizes={candidates ? sizes : undefined}
      loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"}
      decoding="async" draggable="false" onError={tryAlternative}
      onLoad={async event => {
        const node = event.currentTarget;
        if (small) rememberPreview(photo, node);
        if (onReady) {
          await node.decode?.().catch(() => {});
          if (image.current === node) onReady();
        }
      }} />
  );
}
