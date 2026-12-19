import PhotoGrid, { Density } from "../components/PhotoGrid.jsx";
import { useFavorites } from "../components/Favorites.jsx";
import Icon from "../components/Icon.jsx";

export default function Saved({ photos, onSelectPhoto, ...layout }) {
  const { ids, temporary } = useFavorites();
  const saved = photos.filter(photo => ids.has(photo.id));
  return (
    <main id="content" tabIndex={-1} className="shell inner-page">
      <div className="page-heading">
        <div>
          <h1>我的收藏</h1>
          <p role="status">{saved.length} 张照片 · {temporary ? "当前浏览器无法存储，刷新后收藏会丢失" : "仅保存在此浏览器"}</p>
        </div>
        {!!saved.length && <Density {...layout} />}
      </div>
      {saved.length ? <PhotoGrid photos={saved} compact={layout.compact} onSelect={onSelectPhoto} /> : (
        <div className="empty-state">
          <Icon name="heart" />
          <p>点击照片右上角的爱心，收藏喜欢的作品。</p>
          <a className="primary" href="#/">浏览作品<Icon name="right" /></a>
        </div>
      )}
    </main>
  );
}
