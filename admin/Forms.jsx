import { useEffect, useRef, useState } from "react";
import { getHeroCaption } from "../src/lib/heroCaption.js";
import { preferredTopics } from "../src/lib/photos.js";
import { assetUrl } from "../src/lib/imageLoading.js";
import Icon from "../src/components/Icon.jsx";
import { displayPhoto } from "./library.js";
import { tokenPage, login } from "./github.js";

export function Dialog({ title, close, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className={"sheet" + (wide ? " wide" : "")} aria-labelledby="panel-title" ref={ref}
    onCancel={e => { e.preventDefault(); close?.(); }}>
    <div className="sheet-head">
      <h2 id="panel-title">{title}</h2>
      {close && <button className="icon-button" aria-label="关闭" onClick={close}><Icon name="close" /></button>}
    </div>
    {children}
  </dialog>;
}

export function SignIn({ onReady, reconnect }) {
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  async function connect(event) {
    event.preventDefault();
    const token = event.currentTarget.elements.credential.value.trim();
    if (!token.startsWith("github_pat_")) {
      setError("请使用以 github_pat_ 开头的细粒度令牌。");
      return;
    }
    setWaiting(true);
    setError("");
    try {
      onReady(await login(token));
    } catch (error) {
      setError(error.message);
    } finally {
      setWaiting(false);
    }
  }
  return <form className="fields" onSubmit={connect} autoComplete="off">
    <label>GitHub 细粒度令牌
      <input name="credential" type="password" placeholder="github_pat_…" required autoComplete="off"
        spellCheck="false" autoCapitalize="none" disabled={waiting} />
    </label>
    <p className="hint">令牌只在本页使用。刷新会退出并清空未发布的草稿。</p>
    {error && <p role="alert">{error}</p>}
    <button className="btn solid" disabled={waiting}>{waiting ? "正在读取图库…" : "登录相册管理"} <Icon name="right" /></button>
    <details>
      <summary>第一次登录，怎样获取令牌？</summary>
      <ol>
        <li>用网站所有者账号打开<a href={tokenPage} target="_blank" rel="noopener noreferrer">创建令牌页面</a>。</li>
        <li>选择 Only select repositories，仅选 camerasnowsong。</li>
        <li>将 Contents 设为 Read and write，选择有效期并生成令牌。复制到上方输入框。</li>
      </ol>
      <p>请妥善保存令牌，不要通过聊天发送给任何人。</p>
    </details>
    {local && !reconnect && <button type="button" className="btn" disabled={waiting} onClick={async () => {
      const { default: records } = await import("../src/data/photos.json");
      onReady({ records });
    }}>本机试用（不发布）</button>}
  </form>;
}

export function AlbumFields({ album }) {
  return <>
    <label>相册名称<input name="title" defaultValue={album?.title} required maxLength={60} pattern=".*\S.*"
      placeholder="例如，北京初雪" /></label>
    <fieldset><legend>题材</legend>
      <div className="choices">{preferredTopics.map(topic =>
        <label key={topic}><input name="topic" type="checkbox" value={topic}
          defaultChecked={album ? album.topics.includes(topic) : topic === "风景"} />{topic}</label>
      )}</div>
    </fieldset>
    <label>相册介绍<textarea name="description" rows="2" maxLength={500}
      defaultValue={album?.description} placeholder="写下拍摄这组照片的缘由（选填）" /></label>
  </>;
}

function readAlbum(data, albums, current) {
  const title = data.get("title").trim();
  const topics = data.getAll("topic");
  if (!title) throw new Error("请输入相册名称。");
  if (albums.some(a => a.id !== current?.id && a.title === title)) throw new Error("相册已存在，请换个名称或直接追加照片。");
  if (!topics.length) throw new Error("请至少选一个题材。");
  return { id: current?.id || "album-" + crypto.randomUUID(), title, topics, description: data.get("description").trim() };
}

export function AlbumForm({ album, albums, save }) {
  const [error, setError] = useState("");
  return <form className="fields" onSubmit={event => {
    event.preventDefault();
    try { save(readAlbum(new FormData(event.currentTarget), albums, album)); }
    catch (error) { setError(error.message); }
  }}>
    <AlbumFields album={album} />
    {error && <p role="alert">{error}</p>}
    <button className="btn solid">保存相册</button>
  </form>;
}

export function UploadForm({ albums, destination, upload, dropped, creating }) {
  const [album, setAlbum] = useState(creating ? "" : destination || albums[0]?.id || "");
  const [error, setError] = useState("");
  const [files, setFiles] = useState(dropped || []);
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  function submit(event) {
    event.preventDefault();
    try {
      const target = album ? albums.find(a => a.id === album) : readAlbum(new FormData(event.currentTarget), albums);
      if (!files.length) throw new Error("请先选择要上传的照片。");
      upload(files, target);
    } catch (error) { setError(error.message); }
  }
  return <form className="fields" onSubmit={submit}>
    {!creating && <label>上传到
      <select value={album} onChange={e => setAlbum(e.target.value)}>
        <option value="">＋ 新建相册</option>
        {albums.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
      </select>
    </label>}
    {!album && <AlbumFields />}
    <input ref={input} type="file" multiple hidden accept="image/jpeg,image/png,image/webp"
      onChange={e => {
        if (e.target.files.length) setFiles(Array.from(e.target.files));
        e.target.value = "";
      }} />
    <button type="button" className={"drop" + (dragging ? " over" : "")}
      onClick={() => input.current.click()}
      onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
      onDrop={e => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(false);
        setFiles(Array.from(e.dataTransfer.files));
      }}>
      <Icon name="up" />
      <strong>{files.length ? "已选择 " + files.length + " 张，点击重新选择" : "选择照片，或拖到这里"}</strong>
      <span>JPG、PNG、WebP · 可多选</span>
    </button>
    {files.length > 0 && <p className="hint file-list">{files.map(file => file.name).join("、")}</p>}
    <p className="hint">照片在本机压缩。点击发布后，公开仓库会收到 WebP 发布图和照片信息，含可读取的拍摄时间。</p>
    {error && <p role="alert">{error}</p>}
    <button className="btn solid">{creating ? "创建并添加照片" : "添加到草稿"}</button>
  </form>;
}

export function PhotoForm({ photo, cover, save, remove }) {
  const { title, location } = getHeroCaption(photo);
  const [star, setStar] = useState(!!photo.star && !photo.homeHidden);
  const [hero, setHero] = useState(false);
  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const year = fields.get("year").trim();
    const patch = {
      title: fields.get("title").trim(), location: fields.get("location").trim(),
      year, description: fields.get("description").trim()
    };
    if (photo.takenAt && year !== photo.year) patch.takenAt = undefined;
    save(patch, star, hero, fields.has("cover"), fields.has("hidden"));
  }
  return <form className="photo-edit" onSubmit={submit}>
    <div>
      <img src={assetUrl(displayPhoto(photo).src)} alt={title} />
      <p className="hint">{photo.albumTitle} · {photo.width} × {photo.height} px</p>
      {photo.takenAt && <p className="hint">拍摄于 {photo.takenAt.replace("T", " ")}</p>}
    </div>
    <div className="fields">
      <label>作品标题<input name="title" maxLength={100} defaultValue={photo.title} placeholder={title} /></label>
      <div className="pair">
        <label>拍摄地点<input name="location" maxLength={100} defaultValue={photo.location} placeholder={location || "选填"} /></label>
        <label>拍摄年份<input name="year" inputMode="numeric" pattern="[0-9]{4}" maxLength={4}
          placeholder="例如 2026" defaultValue={photo.year} /></label>
      </div>
      <label>照片说明<textarea name="description" rows="2" maxLength={1000} defaultValue={photo.description} /></label>
      <div className="choices">
        <label><input type="checkbox" name="cover" defaultChecked={cover} />相册封面</label>
        <label><input type="checkbox" checked={star} onChange={e => {
          setStar(e.target.checked);
          if (!e.target.checked) setHero(false);
        }}/>首页精选</label>
        <label><input type="checkbox" checked={hero} onChange={e => {
          setHero(e.target.checked);
          if (e.target.checked) setStar(true);
        }}/>设为轮播首图</label>
        {!photo.local && <label><input type="checkbox" name="hidden" defaultChecked={photo.hidden}/>隐藏照片</label>}
      </div>
      {!photo.local && <p className="hint">隐藏会从图库撤下照片，公开仓库和图片直链仍可访问。</p>}
      <div className="row end">
        <button type="button" className="btn danger" onClick={remove}>{photo.local ? "移除照片" : "删除照片"}</button>
        <button className="btn solid">保存更改</button>
      </div>
    </div>
  </form>;
}
