import PhotoGrid, { Density } from "../components/PhotoGrid.jsx";
import PhotoImage from "../components/PhotoImage.jsx";
import Icon from "../components/Icon.jsx";
import { getAlbums, getPhotosByAlbum } from "../lib/photos.js";
import { albumUrl } from "../lib/routes.js";
import { albumNote } from "../lib/heroCaption.js";

export default function Portfolio({ photos, onSelectPhoto, filter, ...layout }) {
  const albums = getAlbums(photos);
  const active = albums.find(album => album.id === filter);
  const next = albums[(albums.indexOf(active) + 1) % albums.length];

  return (
    <main id="content" tabIndex={-1} className="shell inner-page">
      {active && <a className="text-link back" href="#/portfolio"><Icon name="left" />全部相册</a>}
      <div className="page-heading">
        <div>
          <h1>{active?.title || "全部相册"}</h1>
          <p>{active ? [...active.topics, `${active.photoCount} 张照片`].join(" · ")
            : `${albums.length} 本相册 · ${photos.length} 张照片`}</p>
          {active && albumNote(active.description, active.title) && <p>{active.description}</p>}
        </div>
        <Density {...layout} />
      </div>
      {active ? (
        <>
          <PhotoGrid photos={getPhotosByAlbum(photos, filter)} compact={layout.compact} onSelect={onSelectPhoto} />
          {albums.length > 1 && <a className="next-album text-link" href={albumUrl(next.id)}>
            下一本相册　{next.title}<Icon name="right" />
          </a>}
        </>
      ) : (
        <div className={layout.compact ? "album-grid compact" : "album-grid"}>
          {albums.map(album => {
            const images = getPhotosByAlbum(photos, album.id);
            const cover = images.find(photo => photo.isAlbumCover) ||
              images.find(photo => photo.star && photo.width > photo.height) || images[0];
            return (
              <a className="album-card" href={albumUrl(album.id)} key={album.id} data-album={album.id}>
                <PhotoImage photo={cover} variant="thumb" sizes="auto" decorative />
                <span className="photo-meta">
                  <strong>{album.title}</strong>
                  <small>{[...album.topics, `${album.photoCount} 张照片`].join(" · ")}</small>
                  <Icon name="diagonal" />
                </span>
              </a>
            );
          })}
        </div>
      )}
    </main>
  );
}
