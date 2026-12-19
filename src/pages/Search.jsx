import { getFeaturedPhotos, getTopics } from "../lib/photos.js";
import { getHeroCaption } from "../lib/heroCaption.js";
import PhotoGrid, { Density } from "../components/PhotoGrid.jsx";

export default function Search({ photos, onSelectPhoto, query, onQuery, ...layout }) {
  const term = query.trim().toLowerCase();
  const results = term ? photos.filter(photo => {
    const { title, location } = getHeroCaption(photo);
    const text = [title, location, photo.title, photo.albumTitle, photo.year, ...(photo.topics || [])].join(" ").toLowerCase();
    return term.split(/\s+/).every(word => text.includes(word));
  }) : getFeaturedPhotos(photos);

  return (
    <main id="content" tabIndex={-1} className="shell inner-page search-page">
      <div className="page-heading">
        <div>
          <h1>{term ? "搜索结果" : "精选作品"}</h1>
          <p role="status">{results.length ? `${results.length} 张照片` : "没有找到相关照片。试试其他题材或年份。"}</p>
        </div>
        {!!results.length && <Density {...layout} />}
      </div>
      <div className="category-filter" role="group" aria-label="按题材搜索">
        {getTopics(photos).map(topic => (
          <button key={topic} aria-pressed={topic.toLowerCase() === term}
            onClick={() => onQuery(topic.toLowerCase() === term ? "" : topic)}>{topic}</button>
        ))}
      </div>
      {!!results.length && <PhotoGrid photos={results} compact={layout.compact} onSelect={onSelectPhoto} />}
    </main>
  );
}
