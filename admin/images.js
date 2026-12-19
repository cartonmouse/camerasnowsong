import { parse } from "exifr";
import { imagePaths } from "./library.js";

async function captureDate(file) {
  // 数字标签可兼容把拍摄时间写在主目录和 EXIF 子目录的两类相机。
  const tags = await parse(file, { gps: false, translateKeys: false, reviveValues: false }).catch(() => null);
  const parts = /^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)/.exec(tags?.[0x9003] || tags?.[0x9004]);
  return parts ? parts.slice(1, 4).join("-") + "T" + parts[4] : "";
}

// 只传给编码器已校正方向、缩小后的像素，不带原文件、GPS 或设备信息。
async function resize(worker, image, edge, quality) {
  const ratio = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  const width = canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  const height = canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  canvas.width = canvas.height = 1;
  const data = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("压缩超时，请重试。")), 90000);
    worker.onmessage = event => { clearTimeout(timer); resolve(event.data); };
    worker.onerror = () => { clearTimeout(timer); reject(new Error("编码器加载失败，请刷新重试。")); };
    worker.postMessage({ pixels, quality }, [pixels.data.buffer]);
  });
  if (!data) throw new Error("无法生成 WebP，请换一张照片重试。");
  return { width, height, blob: new Blob([data], { type: "image/webp" }) };
}

async function prepare(worker, file, album) {
  if (!/^(image\/(jpeg|png|webp))$/i.test(file.type) && (file.type || !/\.(jpe?g|png|webp)$/i.test(file.name))) {
    throw new Error("请使用 JPG、PNG 或 WebP。");
  }
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode().catch(() => { throw new Error("无法打开，请重新导出这张照片。"); });
    const takenAt = await captureDate(file);
    const thumb = await resize(worker, image, 720, 76);
    const large = await resize(worker, image, 2200, 84);
    const id = "photo-" + crypto.randomUUID().replaceAll("-", "");
    return {
      id, title: "", album: album.id, albumTitle: album.title, albumDescription: album.description,
      category: album.id, topics: album.topics, year: takenAt.slice(0, 4), takenAt,
      description: "", location: "", star: false, isAlbumCover: false, featured: false,
      width: large.width, height: large.height, thumbWidth: thumb.width, thumbHeight: thumb.height,
      publishStatus: "published", managedOnline: true, ...imagePaths(id),
      local: {
        src: large.blob, thumb: thumb.blob, srcUrl: URL.createObjectURL(large.blob),
        thumbUrl: URL.createObjectURL(thumb.blob)
      }
    };
  } finally {
    URL.revokeObjectURL(image.src);
    image.removeAttribute("src");
  }
}

export async function processBatch(files, album, progress) {
  const worker = new Worker(new URL("./webp.worker.js", import.meta.url), { type: "module" });
  const photos = [];
  const errors = [];
  try {
    for (const [index, file] of files.entries()) {
      progress("正在压缩 " + (index + 1) + " / " + files.length);
      try {
        photos.push(await prepare(worker, file, album));
      } catch (error) {
        errors.push(file.name + " · " + error.message);
      }
    }
  } finally {
    worker.terminate();
  }
  return { photos, errors };
}

export function releaseImages(photos) {
  for (const photo of photos) {
    if (!photo.local) continue;
    URL.revokeObjectURL(photo.local.srcUrl);
    URL.revokeObjectURL(photo.local.thumbUrl);
  }
}
