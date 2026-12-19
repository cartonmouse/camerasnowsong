import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import { getFeaturedPhotos } from "./src/lib/photos.js";
import { getCoverPhotos } from "./src/lib/heroCaption.js";

const base = process.env.DEPLOY_TARGET === "github-pages" && process.env.CUSTOM_DOMAIN !== "true" ? "/camerasnowsong/" : "/";

function featuredPhotos() {
  return getFeaturedPhotos(JSON.parse(readFileSync("src/data/photos.json", "utf8")));
}

function galleryImages() {
  const moduleId = "virtual:photo-previews";
  let dev;
  return {
    name: "gallery-images",
    configResolved(config) {
      dev = config.command === "serve";
    },
    transformIndexHtml() {
      const cover = getCoverPhotos(featuredPhotos())[0]?.src;
      if (!cover?.startsWith("/site-photos/")) return;
      const url = JSON.stringify(base + cover.slice(1)).replaceAll("<", "\\u003c");
      // 静态站点的不同页面共用同一份 HTML，只有图库和题材页展示轮播。
      return [{
        tag: "script",
        injectTo: "head-prepend",
        children: `if (/^#?\\/?$|^#\\/portfolio\\/topic(?:\\/|$)/.test(location.hash)) {
          const link = document.createElement("link");
          link.rel = "preload";
          link.as = "image";
          link.fetchPriority = "high";
          link.href = ${url};
          document.head.append(link);
        }`
      }];
    },
    resolveId(id) {
      if (id === moduleId) return "\0" + id;
    },
    load(id) {
      if (id !== "\0" + moduleId) return;
      this.addWatchFile(resolve("src/data/photos.json"));
      // 只给首页可见精选提供内嵌预览，封面优先，避免脚本随相册数量增长。
      const featured = featuredPhotos();
      const ids = [...new Set([...getCoverPhotos(featured), ...featured].map(photo => photo.id))].slice(0, 12);
      let result;
      try {
        const python = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
        result = JSON.parse(execFileSync(python, ["scripts/photo-previews.py", ...ids], {
          encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]
        }));
      } catch (error) {
        if (error.code !== "ENOENT" && !String(error.stderr).includes("No module named 'PIL'")) throw error;
        this.warn("未找到 Python 或 Pillow，将继续使用现有缩略图和大图。");
        return "export const inlinePreviews = {}; export default {}";
      }
      // 缓存文件已按内容命名。仅输出清单仍在使用的文件，开发时也只需加载一份索引。
      const entries = {};
      for (const { id, file, width } of result.previews) {
        const local = ".photo-previews/" + file;
        const fileName = "assets/" + file;
        if (!dev) this.emitFile({ type: "asset", fileName, source: readFileSync(local) });
        entries[id] = { src: base + (dev ? local : fileName), width };
      }
      return "export const inlinePreviews = " + JSON.stringify(result.inline) + "; export default " + JSON.stringify(entries);
    }
  };
}

export default defineConfig({ base, plugins: [galleryImages()] });
