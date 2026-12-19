import { getFeaturedPhotos } from "../src/lib/photos.js";
import { getCoverPhotos } from "../src/lib/heroCaption.js";

export const visiblePhotos = photos => photos.filter(p => !p.hidden && !p.removed);
export const favorites = photos => visiblePhotos(photos)
  .filter(p => p.star && !p.homeHidden)
  .sort((a, b) => (a.homeOrder ?? Infinity) - (b.homeOrder ?? Infinity));

export function updateById(photos, id, fields) {
  return photos.map(p => p.id === id ? { ...p, ...fields } : p);
}

export function move(photos, id, offset) {
  const from = photos.findIndex(p => p.id === id);
  if (from < 0) return photos;
  const target = Math.max(0, Math.min(photos.length - 1, from + offset));
  const copy = photos.slice();
  copy.splice(target, 0, ...copy.splice(from, 1));
  return copy;
}

export function moveInAlbum(photos, id, offset) {
  const album = photos.find(p => p.id === id).album;
  const matches = p => p.album === album && !p.hidden && !p.removed;
  const reordered = move(photos.filter(matches), id, offset);
  let index = 0;
  return photos.map(p => matches(p) ? reordered[index++] : p);
}

export function reorderHome(photos, ordered) {
  const order = new Map(ordered.map((p, i) => [p.id, i]));
  return photos.map(p => order.has(p.id) ? { ...p, star: true, homeHidden: false, homeOrder: order.get(p.id) } : p);
}

export function toggleStar(photos, id) {
  const selected = photos.find(p => p.id === id);
  const list = favorites(photos);
  if (list.some(p => p.id === id)) {
    if (list.length === 1) throw new Error("请先选一张新的首页照片，再移除最后一张。");
    return updateById(photos, id, { star: false, homeOrder: undefined, coverOrder: undefined });
  }
  return reorderHome(photos, [selected, ...list]);
}

export function makeHero(photos, id) {
  const list = favorites(photos);
  const updated = reorderHome(photos, [photos.find(p => p.id === id), ...list.filter(p => p.id !== id)]);
  const featured = getFeaturedPhotos(visiblePhotos(updated));
  const covers = [id, ...getCoverPhotos(featured).map(p => p.id).filter(key => key !== id)].slice(0, 5);
  return updated.map(p => ({ ...p, coverOrder: covers.includes(p.id) ? covers.indexOf(p.id) : undefined }));
}

export function imagePaths(id) {
  if (!/^photo-[a-f0-9]{32}$/.test(id)) throw new Error("新照片编号无效，请重新选择图片。");
  const prefix = "/site-photos/albums/uploads/" + id;
  return { thumb: prefix + "-thumb.webp", src: prefix + "-large.webp" };
}

export function displayPhoto(photo) {
  return photo.local ? { ...photo, src: photo.local.srcUrl, thumb: photo.local.thumbUrl } : photo;
}

export function publication(base, draft) {
  // 编辑仅标记移除。拒绝任何意外截断、旧文件路径变化和重复编号。
  const byId = new Map(draft.map(p => [p.id, p]));
  if (byId.size !== draft.length || base.some(p => !byId.has(p.id))) {
    throw new Error("照片清单不完整，请重新读取图库。");
  }
  const originals = new Map(base.map(p => [p.id, p]));
  const records = [];
  const images = [];
  const deleted = [];
  for (const item of draft) {
    const { local, removed, ...photo } = item;
    const old = originals.get(photo.id);
    if (old && (old.src !== photo.src || old.thumb !== photo.thumb || local)) {
      throw new Error("已有照片的地址发生变化，请重新读取图库。");
    }
    if (removed) {
      if (old) deleted.push(old);
      continue;
    }
    if (!old) {
      const paths = imagePaths(photo.id);
      if (!local || photo.thumb !== paths.thumb || photo.src !== paths.src) {
        throw new Error("新照片缺少发布图，请重新选择图片。");
      }
      if (photo.hidden) throw new Error("新照片还未公开，请先取消隐藏或从草稿移除。");
      for (const key of ["thumb", "src"]) {
        if (local[key]?.type !== "image/webp") throw new Error("请重新选择未能转换的图片。");
        images.push({ path: "public" + paths[key], blob: local[key] });
      }
    }
    if (old && JSON.stringify(photo) !== JSON.stringify(old)) photo.managedOnline = true;
    records.push(photo);
  }
  if (!visiblePhotos(records).length) throw new Error("请至少保留一张可见照片。");
  const keep = new Set(records.flatMap(p => [p.thumb, p.src]));
  const remove = new Set();
  for (const photo of deleted) {
    for (const path of [photo.thumb, photo.src]) {
      if (keep.has(path)) continue;
      const decoded = decodeURIComponent(path);
      if (!/^\/site-photos\/albums\/[^/\\]+\/photo-[a-f0-9]+-(thumb|large)\.webp$/.test(decoded) ||
          decoded.split("/").some(part => part === ".." || part === ".")) {
        throw new Error("发布图路径异常，已停止删除。请检查照片清单。");
      }
      remove.add("public" + decoded);
    }
  }
  return { records, images, remove: [...remove], deleted };
}
