import { createRoot } from "react-dom/client";
import { useEffect, useRef, useState } from "react";
import App from "../src/App.jsx";
import Icon from "../src/components/Icon.jsx";
import { getHeroCaption, withAlbumNumbers, getCoverPhotos } from "../src/lib/heroCaption.js";
import { getAlbumCover, getAlbums, getFeaturedPhotos } from "../src/lib/photos.js";
import { assetUrl } from "../src/lib/imageLoading.js";
import { albumUrl } from "../src/lib/routes.js";
import { AlbumForm, Dialog, PhotoForm, SignIn, UploadForm } from "./Forms.jsx";
import { actions, publish } from "./github.js";
import { processBatch, releaseImages } from "./images.js";
import {
  displayPhoto, favorites, makeHero, move, moveInAlbum, publication, reorderHome,
  toggleStar, updateById, visiblePhotos
} from "./library.js";
import "../src/styles.css";
import "./studio.css";

const homepage = import.meta.env.BASE_URL;
const views = { albums: "全部相册", home: "首页精选", hidden: "已隐藏", trash: "待删除" };

function Brand() {
  return <a className="brand" href={homepage} target="_blank" rel="noopener">
    <img width="36" height="36" alt="" src={homepage + "journal-mark.svg"} />镜头手记
  </a>;
}

function Login({ start }) {
  const cover = document.querySelector('meta[name="login-cover"]')?.content;
  return <main className="studio entrance">
    <section>
      <Brand />
      <div className="gate">
        <h1>相册管理</h1>
        <p className="hint">登录后可上传作品、整理相册和发布精选。</p>
        <SignIn onReady={start} />
      </div>
      <a className="text-link" href={homepage}><Icon name="left" />返回作品图库</a>
    </section>
    <figure>
      {cover && <img src={cover} alt="" />}
    </figure>
  </main>;
}

function Image({ item }) {
  return <img alt="" src={assetUrl(displayPhoto(item).thumb)} width={item.thumbWidth}
    height={item.thumbHeight} loading="lazy" decoding="async" />;
}

function AlbumGrid({ albums, photos, open }) {
  return <div className="contact-sheet">
    {albums.map(album => {
      const members = photos.filter(p => p.album === album.id);
      const available = visiblePhotos(members);
      const cover = getAlbumCover(available) || members[0];
      return <button className="tile" key={album.id} onClick={() => open(album.id)}>
        <Image item={cover} />
        <strong>{album.title}</strong>
        <span className="hint">{available.length} 张 · {album.topics.join(" / ") || "未分类"}</span>
      </button>;
    })}
  </div>;
}

function PhotoGrid({ list, view, edit, change, restore, cover, highlighted, heroes }) {
  return <div className="contact-sheet">
    {list.map((item, index) => {
      const title = getHeroCaption(item).title;
      const selected = item.star && !item.homeHidden;
      const home = view === "home";
      const inactive = view === "hidden" || view === "trash";
      const badge = home ? (highlighted.some(p => p.id === item.id) ? "第 " + (index + 1) + " 张" : "候选")
        : cover?.id === item.id ? "相册封面" : item.local ? "新增" : "";
      const hero = heroes.findIndex(p => p.id === item.id);
      const shift = offset => change(photos => home
        ? reorderHome(photos, move(favorites(photos), item.id, offset))
        : moveInAlbum(photos, item.id, offset));
      return <article key={item.id} className="print">
        <button className="tile" onClick={() => inactive ? restore(item) : edit(item)}>
          <span className="sr-only">{inactive ? "恢复 " : "编辑 "}</span>
          <Image item={item} />
          {badge && <span className="badge">{badge}</span>}
          <strong>{title}</strong>
          <span className="hint">{[home || inactive ? item.albumTitle : item.location, item.year,
            !inactive && hero !== -1 && (hero === 0 ? "轮播首图" : "轮播图")].filter(Boolean).join(" · ")}</span>
        </button>
        {inactive ? <button className="btn" onClick={() => restore(item)}>恢复照片</button> :
        <div className="row tools">
          <button aria-label={(selected ? "已精选 " : "精选 ") + title} aria-pressed={selected} onClick={() => change(photos => toggleStar(photos, item.id))}>
            <span aria-hidden="true">{selected ? "★" : "☆"}</span>{selected ? "已精选" : "精选"}
          </button>
          <button aria-label={"前移 " + title} disabled={index === 0} onClick={() => shift(-1)}><Icon name="previous" /></button>
          <button aria-label={"后移 " + title} disabled={index === list.length - 1} onClick={() => shift(1)}><Icon name="next" /></button>
        </div>}
      </article>;
    })}
  </div>;
}

function Studio() {
  const [session, setSession] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [view, setView] = useState("albums");
  const [albumId, setAlbumId] = useState("");
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [retryLogin, setRetryLogin] = useState(false);
  const [dragging, setDragging] = useState(false);
  const main = useRef(null);
  const dirty = session && photos !== session.records;
  const close = () => setPanel(null);

  useEffect(() => {
    if (!dirty && !busy) return;
    function warn(event) { event.preventDefault(); event.returnValue = true; }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);

  function navigate(next, id = "") {
    setQuery("");
    setView(next);
    setAlbumId(id);
    setProblem("");
    setNotice("");
    setDragging(false);
    close();
    window.scrollTo(0, 0);
    main.current?.focus();
  }
  function start(next) {
    setSession(next);
    setPhotos(next.records);
    setSubmitted(false);
    setRetryLogin(false);
    navigate("albums");
  }

  if (!session) return <Login start={start} />;
  if (preview) return <>
    <div className="studio preview-tools">
      <button className="btn solid" onClick={() => {
        history.replaceState(null, "", location.pathname);
        document.title = "相册管理 · 镜头手记";
        setPreview(null);
        window.scrollTo(0, 0);
      }}><Icon name="left" />返回编辑</button>
    </div>
    <App photos={preview} />
  </>;

  const live = visiblePhotos(photos);
  const hidden = photos.filter(p => p.hidden && !p.removed);
  const removed = photos.filter(p => p.removed);
  const albums = getAlbums(photos.filter(p => !p.removed));
  const album = albums.find(a => a.id === albumId);
  const featured = getFeaturedPhotos(live);
  const heroes = getCoverPhotos(featured);
  const list = view === "home" ? favorites(photos) : view === "hidden" ? hidden :
    view === "trash" ? removed : live.filter(p => p.album === albumId);
  const numbered = new Map(withAlbumNumbers(photos.filter(p => !p.removed)).map(p => [p.id, p]));
  const cover = album && getAlbumCover(list);
  const filtered = albums.filter(a => [a.title, ...a.topics].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const overview = !album && view === "albums";
  const title = album?.title || views[view];
  const hint = overview ? albums.length + " 本相册 · " + live.length + " 张可见照片" :
    album ? list.length + " 张照片 · " + album.topics.join(" / ") :
    view === "home" ? "前 " + (live.find(p => p.homeLimit)?.homeLimit || 12) + " 张展示在首页。用左右箭头调整顺序。" :
    view === "hidden" ? "从作品图库撤下，公开仓库和图片直链仍可访问。" :
    "发布前可恢复。发布后将从当前版本删除，Git 历史仍保留。";

  function change(edit, message = "更改已加入草稿") {
    try {
      const next = edit(photos);
      if (!visiblePhotos(next).length) throw new Error("请至少保留一张可见照片。");
      setPhotos(next);
      setProblem("");
      setNotice(message);
      close();
    } catch (e) {
      setProblem(e.message);
      close();
    }
  }

  async function upload(files, destination) {
    close();
    setBusy("准备压缩照片");
    setProblem("");
    setNotice("");
    try {
      const { photos: added, errors } = await processBatch(files, destination, setBusy);
      if (added.length) {
        navigate("albums", destination.id);
        change(old => [...old, ...added], "已添加 " + added.length + " 张照片到草稿，点击照片可编辑。");
      }
      if (errors.length) setProblem(errors.join("　"));
    } catch (e) { setProblem(e.message); }
    finally { setBusy(""); }
  }

  function saveAlbum(next) {
    change(old => old.map(p => {
      if (p.album !== next.id) return p;
      return { ...p, albumTitle: next.title, albumDescription: next.description,
        topics: next.topics.join() === album.topics.join() ? p.topics : next.topics };
    }));
  }

  function savePhoto(patch, star, hero, isCover, hide) {
    const item = panel.item;
    change(old => {
      let next = updateById(old, item.id, { ...patch, hidden: hide || undefined });
      if (isCover) next = next.map(p => p.album !== item.album ? p : { ...p, isAlbumCover: p.id === item.id });
      else if (item.isAlbumCover) next = updateById(next, item.id, { isAlbumCover: false });
      if (hide) return next;
      if (hero) return makeHero(next, item.id);
      if (star !== (!!item.star && !item.homeHidden)) next = toggleStar(next, item.id);
      return next;
    });
  }

  function review() {
    try {
      const plan = publication(session.records, photos);
      setProblem("");
      setPanel({ kind: "publish", plan });
    } catch (e) { setProblem(e.message); }
  }

  async function submit() {
    close();
    setBusy("核对线上版本");
    setNotice("");
    setProblem("");
    try {
      const next = await publish(session, photos, setBusy);
      releaseImages(photos);
      start(next);
      setSubmitted(true);
      setNotice("已提交到 GitHub，网站正在构建。");
    } catch (e) {
      setProblem(e.message);
      setRetryLogin(true);
    } finally { setBusy(""); }
  }

  function reconnect(next) {
    if (JSON.stringify(next.records) !== JSON.stringify(session.records)) {
      throw new Error("线上图库已变化，请另开窗口核对差异。本页仍保留草稿。");
    }
    setSession(next);
    setRetryLogin(false);
    setProblem("");
    close();
  }

  function discard(logout) {
    releaseImages(photos);
    start(session);
    if (logout) setSession(null);
  }

  return <div className="studio desk" onDragOver={e => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    if (!panel && !busy) setDragging(true);
  }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
    onDrop={e => {
      e.preventDefault();
      setDragging(false);
      if (!busy && !panel && e.dataTransfer.files.length) setPanel({ kind: "upload", files: Array.from(e.dataTransfer.files) });
    }}>
    <header>
      <div className="wrap row">
        <Brand />
        <span className="mode">{session.token ? "相册管理" : "本机试用"}</span>
        <div className="row actions">
          <button className="btn" onClick={() => {
            const hash = album && list.length ? albumUrl(album.id) : overview ? "#/portfolio" : "#/";
            history.replaceState(null, "", hash);
            setPreview(withAlbumNumbers(live.map(displayPhoto)));
            window.scrollTo(0, 0);
          }}>预览</button>
          <button className="btn solid" disabled={!dirty} onClick={review}>发布更改</button>
          <button className="exit" onClick={() => dirty ? setPanel({ kind: "exit" }) : discard(true)}>退出</button>
        </div>
      </div>
    </header>
    <main className="wrap" ref={main} tabIndex={-1}>
      <nav className="row" aria-label="管理栏目">
        {Object.entries(views).map(([id, name]) =>
          <button key={id} aria-current={view === id ? "page" : undefined} onClick={() => navigate(id)}>
            {name}{id === "hidden" && !!hidden.length && " " + hidden.length}
            {id === "trash" && !!removed.length && " " + removed.length}
          </button>)}
      </nav>
      {album && <button className="text-link" onClick={() => navigate("albums")}><Icon name="left" />返回全部相册</button>}
      <div className="desk-head">
        <div><h1>{title}</h1><p className="hint">{hint}</p></div>
        {view === "albums" && <div className="row commands">
          {overview && <label className="search"><Icon name="search" /><input type="search" aria-label="搜索相册" value={query}
            onChange={e => setQuery(e.target.value)} placeholder="搜索相册或题材" /></label>}
          <button className="btn" onClick={() => setPanel({ kind: album ? "album" : "new" })}>
            {album ? "编辑相册" : "新建相册"}
          </button>
          <button className="btn solid" onClick={() => setPanel({ kind: "upload" })}><Icon name="up" />上传照片</button>
        </div>}
      </div>
      {problem && <p className="message" role="alert">{problem}</p>}
      {retryLogin && <button className="btn" onClick={() => setPanel({ kind: "reconnect" })}>保留草稿并重新登录</button>}
      {(dirty || notice || submitted) && <div className="row message">
        <span role="status">{notice || (dirty ? "草稿仅保存在本页，刷新后会丢失。" : "")}</span>
        {dirty && <button onClick={() => setPanel({ kind: "discard" })}>放弃草稿</button>}
        {submitted && <a href={actions} target="_blank" rel="noopener">查看发布进度</a>}
      </div>}
      {overview ? filtered.length ? <AlbumGrid albums={filtered} photos={photos.filter(p => !p.removed)}
        open={id => navigate("albums", id)} /> : <p className="empty-state">没找到相册，请换个关键词。</p>
        : list.length ? <PhotoGrid list={list.map(p => numbered.get(p.id) || p)} view={view} cover={cover} heroes={heroes}
          edit={item => setPanel({ kind: "edit", item })} change={change} highlighted={featured}
          restore={item => change(old => updateById(old, item.id, view === "hidden" ? { hidden: undefined } : { removed: undefined }))} />
          : <p className="empty-state">{album ? "暂无可见照片，可上传或从已隐藏中恢复。" : "这里暂时没有照片。"}</p>}
    </main>
    {dragging && <div className="drag-mask">松开以选择目标相册</div>}
    {busy && <Dialog title="正在处理"><p role="status">{busy}</p></Dialog>}
    {["new", "upload"].includes(panel?.kind) && <Dialog title={panel.kind === "new" ? "新建相册" : "上传照片"} close={close}>
      <UploadForm albums={albums} destination={album?.id} upload={upload} dropped={panel.files} creating={panel.kind === "new"} />
    </Dialog>}
    {panel?.kind === "reconnect" && <Dialog title="重新登录" close={close}>
      <SignIn onReady={reconnect} reconnect />
    </Dialog>}
    {panel?.kind === "album" && <Dialog title="编辑相册" close={close}>
      <AlbumForm album={album} albums={albums} save={saveAlbum} />
    </Dialog>}
    {panel?.kind === "edit" && <Dialog title="编辑照片" close={close} wide>
      <PhotoForm photo={panel.item} cover={panel.item.isAlbumCover}
        save={savePhoto} remove={() => setPanel({ kind: "remove", item: panel.item })} />
    </Dialog>}
    {panel?.kind === "remove" && <Dialog title="从图库移除这张照片？" close={close}>
      <p>《{getHeroCaption(panel.item).title}》会移到待删除，发布前可以恢复。</p>
      <div className="row end"><button className="btn" onClick={close}>取消</button>
        <button className="btn danger" onClick={() => change(old => updateById(old, panel.item.id, { removed: true }), "已移到待删除，可随时恢复。")}>
          移到待删除
        </button></div>
    </Dialog>}
    {["discard", "exit"].includes(panel?.kind) && <Dialog title="放弃未发布的草稿？" close={close}>
      <p>本次添加的照片和修改会丢失，线上图库保持不变。</p>
      <div className="row end"><button className="btn" onClick={close}>继续编辑</button>
        <button className="btn danger" onClick={() => discard(panel.kind === "exit")}>放弃草稿{panel.kind === "exit" && "并退出"}</button></div>
    </Dialog>}
    {panel?.kind === "publish" && <Dialog title={session.token ? "发布到公开网站？" : "本机试用 · 发布预览"} close={close}>
      <div className="fields">
        <p>{getAlbums(live).length} 本可见相册 · {live.length} 张可见照片 · {featured.length} 张首页精选</p>
        <p>新增 {panel.plan.images.length / 2} 张，隐藏合计 {hidden.length} 张，删除 {panel.plan.deleted.length} 张。</p>
        {!!panel.plan.deleted.length && <p role="alert">将从当前版本删除以下照片及发布图。Git 历史仍会保留。
          {panel.plan.deleted.map(p => p.albumTitle + " / " + p.title).join("、")}</p>}
        {session.token ? <>
          <p className="hint">更改将写入公开仓库并触发网站部署。照片信息和隐藏的图片仍可能被访问。</p>
          <button className="btn solid" onClick={submit}>确认发布</button>
        </> : <p className="hint">试用期间不会写入仓库。退出试用后，用 GitHub 令牌登录即可正式管理。</p>}
        <button className="btn" onClick={close}>返回编辑</button>
      </div>
    </Dialog>}
  </div>;
}

createRoot(document.getElementById("root")).render(<Studio />);
