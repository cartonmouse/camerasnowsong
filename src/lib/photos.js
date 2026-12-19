export const preferredTopics = ["风景", "人像", "Cosplay", "人文", "日常"];

export function getTopics(photos) {
  const found = new Set();
  for (const photo of photos) {
    for (const topic of photo.topics || []) {
      if (topic) found.add(topic);
    }
  }

  return preferredTopics.filter((topic) => found.has(topic));
}

export function getAlbums(photos) {
  const albums = new Map();
  for (const photo of photos) {
    const id = photo.album || photo.category;
    const title = photo.albumTitle || photo.category || id;
    if (id && !albums.has(id)) {
      albums.set(id, { id, title, description: photo.albumDescription || "", topics: [], photoCount: 0 });
    }
    const album = albums.get(id);
    if (!album) continue;
    album.photoCount += 1;
    for (const topic of photo.topics || []) {
      if (topic && !album.topics.includes(topic)) {
        album.topics.push(topic);
      }
    }
  }
  return [...albums.values()];
}

export function getAlbumCover(images) {
  return images.find(photo => photo.isAlbumCover) ||
    images.find(photo => photo.star && photo.width > photo.height) || images[0];
}

export function getAlbumDetails(photos, albumId) {
  return getAlbums(photos).find((album) => album.id === albumId) || null;
}

export function getFeaturedPhotos(records) {
  const photos = records.filter(photo => !photo.hidden);
  const starred = photos.filter((photo) => photo.star && !photo.homeHidden);
  if (starred.length > 0) {
    const limit = photos.find((photo) => Number.isInteger(photo.homeLimit))?.homeLimit || 12;
    return starred
      .map((photo, index) => ({ photo, index }))
      .sort((a, b) => {
        const aOrder = Number.isInteger(a.photo.homeOrder) ? a.photo.homeOrder : Number.MAX_SAFE_INTEGER;
        const bOrder = Number.isInteger(b.photo.homeOrder) ? b.photo.homeOrder : Number.MAX_SAFE_INTEGER;
        if (aOrder !== bOrder) return aOrder - bOrder;
        return a.index - b.index;
      })
      .map((item) => item.photo)
      .slice(0, limit);
  }
  return photos.filter((photo) => photo.featured).slice(0, 12);
}

export function getPhotosByTopic(photos, topic) {
  if (!topic || topic === "all") {
    return photos;
  }
  return photos.filter((photo) => (photo.topics || []).includes(topic));
}

export function getPhotosByAlbum(photos, album) {
  if (!album || album === "all") {
    return photos;
  }
  return photos.filter((photo) => (photo.album || photo.category) === album);
}

export function getLightboxContextPhotos(photos, { view, filter, photo }) {
  if (view === "album") {
    return getPhotosByAlbum(photos, filter);
  }

  if (view === "topic") {
    if (filter && filter !== "all") {
      return getPhotosByTopic(photos, filter);
    }

    const primaryTopic = photo?.topics?.[0];
    if (primaryTopic) {
      return getPhotosByTopic(photos, primaryTopic);
    }
  }

  return photos;
}
