import { publication } from "./library.js";

const repository = "cartonmouse/camerasnowsong";
const branch = "main";
const manifest = "src/data/photos.json";
export const actions = "https://github.com/" + repository + "/actions";
export const tokenPage = "https://github.com/settings/personal-access-tokens/new?name=Snowsong%20Albums&target_name=cartonmouse&contents=write&expires_in=30";
const conflict = "图库已有更新。请另开后台核对最新版本，再重新应用更改。本页草稿仍保留。";

async function api(token, path, method = "GET", body, raw = false) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch("https://api.github.com" + path, {
      method, body: body && JSON.stringify(body), cache: "no-store",
      credentials: "omit", redirect: "error", signal: controller.signal,
      headers: {
        Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
        Authorization: "Bearer " + token,
        ...(body && { "Content-Type": "application/json" })
      }
    });
    if (response.status === 401) throw new Error("登录凭据无效或已过期，请重新生成 GitHub 令牌。");
    if ([403, 404].includes(response.status)) throw new Error("无法访问图库，请检查令牌的仓库范围、Contents 读写权限和 API 额度。");
    if ([409, 422].includes(response.status) && method === "PATCH") throw new Error(conflict);
    if (!response.ok) throw new Error("GitHub 请求失败（" + response.status + "），请检查权限或稍后重试。");
    return await response.json();
  } catch (error) {
    if (error instanceof TypeError || error.name === "AbortError") {
      throw new Error("未收到 GitHub 响应，请检查网络。若已提交，请先查看发布记录。");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

const repo = "/repos/" + repository;
async function head(token) {
  const { object } = await api(token, repo + "/git/ref/heads/" + branch);
  return object.sha;
}

export async function login(token) {
  const user = await api(token, "/user");
  if (user.login.toLowerCase() !== repository.split("/")[0]) throw new Error("请使用网站所有者的 GitHub 账号登录。");
  const sha = await head(token);
  const records = await api(token, repo + "/contents/" + manifest + "?ref=" + sha, "GET", null, true);
  if (!Array.isArray(records) || !records.length || records.some(p => !p.id || !p.src || !p.thumb)) {
    throw new Error("线上清单格式不完整。请先检查仓库中的照片数据。");
  }
  return { token, sha, records };
}

async function base64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 16384) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
  }
  return btoa(binary);
}

export async function publish(session, draft, progress) {
  const { token, sha } = session;
  if (!token) throw new Error("请先登录 GitHub。");
  const { images, records, remove } = publication(session.records, draft);
  if (await head(token) !== sha) throw new Error(conflict);
  const commit = await api(token, repo + "/git/commits/" + sha);
  const entry = { type: "blob", mode: "100644" };
  const tree = [{ ...entry, path: manifest, content: JSON.stringify(records, null, 2) + "\n" }];
  for (const path of remove) tree.push({ ...entry, path, sha: null });
  for (const [index, image] of images.entries()) {
    progress("上传发布图 " + (index + 1) + " / " + images.length);
    const data = await api(token, repo + "/git/blobs", "POST", {
      content: await base64(image.blob), encoding: "base64"
    });
    tree.push({ ...entry, path: image.path, sha: data.sha });
  }
  progress("正在提交图库");
  const next = await api(token, repo + "/git/trees", "POST", { base_tree: commit.tree.sha, tree });
  const saved = await api(token, repo + "/git/commits", "POST", {
    message: "更新镜头手记相册与精选作品", tree: next.sha, parents: [sha]
  });
  // 分支在处理图片期间也可能前进。只允许从当前父提交快进。
  await api(token, repo + "/git/refs/heads/" + branch, "PATCH", { sha: saved.sha, force: false });
  return { token, sha: saved.sha, records };
}
