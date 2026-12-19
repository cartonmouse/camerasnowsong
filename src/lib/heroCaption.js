// 展示用图注独立于同步脚本生成的清单。相册内手写的标题和地点优先。
const captions = {
  "photo-bb8c9faa0d": ["角楼晚照", "北京 · 故宫", "落日映出角楼、树梢和护城河的剪影"],
  "photo-a851814559": ["树影入门", "北京 · 北京大学", "树荫下的自行车与阳光照亮的圆门"],
  "photo-0dd9e963cd": ["廊下暮色", "", "透过廊柱看晚霞与倚栏的人"],
  "photo-56cfc34e16": ["角楼倒影", "北京 · 故宫", "蓝天下，角楼倒映在护城河中"],
  "photo-e60630339f": ["湖光塔影", "北京 · 北京大学", "博雅塔和岸边垂柳倒映在未名湖中"],
  "photo-648cfaa6a0": ["林间光影", "北京 · 地坛", "林荫道尽头的阳光穿过树冠"],
  "photo-6ea6ec2366": ["暮色枝头", "", "深蓝暮色中交错的树枝剪影"],
  "photo-13c719fc38": ["山在窗前", "水长城", "从城墙的拱洞望向远山"]
};

// 封面只从当前可见的首页精选中选取。调整精选不会公开隐藏的照片。
const coverIds = [
  "photo-bb8c9faa0d", "photo-a851814559", "photo-0dd9e963cd",
  "photo-56cfc34e16", "photo-e60630339f"
];

export function getCoverPhotos(featured) {
  const custom = featured.filter(photo => Number.isInteger(photo.coverOrder))
    .sort((a, b) => a.coverOrder - b.coverOrder);
  if (custom.length) return custom.slice(0, 5);
  const selected = coverIds.map(id => featured.find(photo => photo.id === id)).filter(Boolean);
  return selected.length ? selected : featured.slice(0, 5);
}

const fileTitle = /^(?:(?:IMG|DSC|DSCF|PXL|DJI|SAM|_MG|ZZH)[_-]?\d+|[\da-f]{32}$|\d+$)/i;

// 按整本相册编号，搜索、精选和题材页共用同一个编号。
export function withAlbumNumbers(photos) {
  const counts = new Map();
  return photos.map(photo => {
    const key = photo.album || photo.category;
    const number = (counts.get(key) || 0) + 1;
    counts.set(key, number);
    const display = { ...photo, albumNumber: String(number).padStart(2, "0") };
    // 小图保留原尺寸。只有一个有效宽度时，避免浏览器收到重复的 srcset 描述符。
    if (display.thumbWidth === display.width) delete display.thumbWidth;
    return display;
  });
}

export function getHeroCaption(photo) {
  const [label, place] = captions[photo?.id] || [];
  const title = photo?.title?.trim();
  const album = photo?.albumTitle || photo?.category;
  return {
    title: title && !fileTitle.test(title) ? title : label || [album, photo?.albumNumber].filter(Boolean).join(" "),
    location: photo?.location?.trim() || place || ""
  };
}

export function photoAlt(photo) {
  return captions[photo.id]?.[2] || getHeroCaption(photo).title || "摄影作品";
}

export function albumNote(description, title) {
  // 忽略扫描生成的默认句子，保留作者填写的相册说明。
  return description?.replace(/^一组关于\d*/, "") === title + "的照片。" ? "" : description;
}
