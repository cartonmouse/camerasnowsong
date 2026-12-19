import { createContext, useContext, useState } from "react";
import Icon from "./Icon.jsx";
import { getHeroCaption } from "../lib/heroCaption.js";

const FavoritesContext = createContext(null);
const storageKey = "snowsong.favorites";

function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) return new Set(saved);
  } catch {
    // 浏览器禁用本地存储时，仍可在当前页面使用收藏。
  }
  return new Set();
}

export function FavoritesProvider({ children }) {
  const [ids, setIds] = useState(readFavorites);
  const [temporary, setTemporary] = useState(false);

  function toggle(id) {
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...next]));
    } catch {
      setTemporary(true);
    }
  }

  return <FavoritesContext.Provider value={{ ids, toggle, temporary }}>{children}</FavoritesContext.Provider>;
}

export function FavoriteButton({ photo }) {
  const { ids, toggle } = useContext(FavoritesContext);
  const saved = ids.has(photo.id);
  return (
    <button className="favorite icon-button" aria-pressed={saved} aria-label={`收藏照片，${getHeroCaption(photo).title}`}
      title={saved ? "取消收藏" : "收藏照片"} onClick={() => toggle(photo.id)}>
      <Icon name="heart" />
    </button>
  );
}

export function useFavorites() {
  return useContext(FavoritesContext);
}
