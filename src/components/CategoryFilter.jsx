import Icon from "./Icon.jsx";

export default function CategoryFilter({ topics, selected, count }) {
  const links = [
    ["featured", "精选作品", "#/"],
    ["all", "全部作品", "#/portfolio/topic/all"],
    ...topics.map(topic => [topic, topic, "#/portfolio/topic/" + encodeURIComponent(topic)])
  ];
  const active = links.find(([id]) => id === selected);
  return (
    <nav className="category-filter" aria-label="题材筛选">
      {links.map(([id, name, href]) => (
        <a key={id} href={href} aria-current={selected === id ? "page" : undefined}>
          {name}{selected === id && <span>{count}</span>}
        </a>
      ))}
      <label className="category-menu">
        {active?.[1] || "选择题材"} <span>{count}</span><Icon name="down" />
        <select value={active?.[2] || ""} aria-label="浏览作品或选择题材"
          onChange={event => { window.location.hash = event.target.value; }}>
          {links.map(([id, name, href]) => <option key={id} value={href}>{name}</option>)}
        </select>
      </label>
    </nav>
  );
}
