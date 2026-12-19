import { useState } from "react";
import { photoAlt } from "../lib/heroCaption.js";

function assetUrl(path) {
  return path?.startsWith("/") ? import.meta.env.BASE_URL + path.slice(1) : path;
}

export default function PhotoImage({ photo, variant = "full", eager = false, decorative = false, sizes }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const small = variant === "thumb" && photo.thumb;
  const src = assetUrl(small || photo.src);
  const width = small ? photo.thumbWidth : photo.width;
  const height = small ? photo.thumbHeight : photo.height;
  const alt = decorative ? "" : photoAlt(photo);

  if (!src || failedSrc === src) {
    return (
      <span className="image-error" style={{ aspectRatio: width && height ? width / height : 1.5 }}>
        {photoAlt(photo)} · 照片加载失败，请刷新重试
      </span>
    );
  }

  return (
    <img src={src} alt={alt} width={width || undefined} height={height || undefined}
      srcSet={small && sizes && photo.thumbWidth && photo.width
        ? `${src} ${photo.thumbWidth}w, ${assetUrl(photo.src)} ${photo.width}w` : undefined}
      sizes={sizes} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"}
      decoding="async" onError={() => setFailedSrc(src)} draggable="false" />
  );
}
