import { useState } from "react";
import Hero from "../components/Hero.jsx";
import PhotoGrid, { Density } from "../components/PhotoGrid.jsx";
import Icon from "../components/Icon.jsx";
import CategoryFilter from "../components/CategoryFilter.jsx";
import { getFeaturedPhotos, getPhotosByTopic, getTopics } from "../lib/photos.js";
import { getCoverPhotos } from "../lib/heroCaption.js";

export default function Home({ photos, onSelectPhoto, filter = "featured", ...layout }) {
  const featured = getFeaturedPhotos(photos);
  const covers = getCoverPhotos(featured);
  const group = filter === "featured" ? featured : getPhotosByTopic(photos, filter);

  return (
    <main id="content" tabIndex={-1} className="shell gallery-page">
      {!!covers.length && <Hero photos={covers} onSelect={onSelectPhoto} />}
      <Gallery key={filter} group={group} filter={filter} topics={getTopics(photos)} onSelectPhoto={onSelectPhoto} {...layout} />
    </main>
  );
}

function Gallery({ group, filter, topics, onSelectPhoto, ...layout }) {
  const [year, setYear] = useState("");
  const years = [...new Set(group.map(item => item.year).filter(Boolean).map(String))].sort().reverse();
  const visible = year ? group.filter(photo => String(photo.year) === year) : group;

  return (
    <section className="highlights" aria-label="摄影作品">
      <div className="gallery-tools">
        <CategoryFilter topics={topics} selected={filter} count={visible.length} />
        <div className="view-tools">
          <label className="year-menu">
            <Icon name="calendar" />{year || "全部年份"}<Icon name="down" />
            <select aria-label="拍摄年份" value={year} onChange={event => {
              setYear(event.target.value);
              window.scrollTo(0, 0);
            }}>
              <option value="">全部年份</option>
              {years.map(date => <option key={date} value={date}>{date}</option>)}
            </select>
          </label>
          <Density {...layout} />
        </div>
      </div>
      <PhotoGrid photos={visible} compact={layout.compact} onSelect={onSelectPhoto} />
      <a className="text-link browse-all" href={filter === "featured" ? "#/portfolio/topic/all" : "#/portfolio"}>
        {filter === "featured" ? "查看全部作品" : "浏览全部相册"}<Icon name="right" />
      </a>
    </section>
  );
}
