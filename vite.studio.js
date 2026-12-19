import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import site from "./vite.config.js";
import { getCoverPhotos } from "./src/lib/heroCaption.js";
import { getFeaturedPhotos } from "./src/lib/photos.js";

// 分开构建，游客只加载一个主脚本，不下载后台、登录逻辑或编码器。
const entry = resolve("admin/index.html");
export default defineConfig({
  ...site,
  plugins: site.plugins.map(plugin => plugin.name !== "gallery-images" ? plugin : {
    ...plugin,
    transformIndexHtml(html, context) {
      if (context.filename !== entry) return plugin.transformIndexHtml(html, context);
      const records = JSON.parse(readFileSync("src/data/photos.json", "utf8"));
      const cover = getCoverPhotos(getFeaturedPhotos(records))[0]?.src;
      if (cover?.startsWith("/site-photos/")) {
        return [{ tag: "meta", attrs: { name: "login-cover", content: site.base + cover.slice(1) } }];
      }
    }
  }),
  build: {
    rolldownOptions: { input: entry },
    copyPublicDir: false,
    emptyOutDir: false
  },
  worker: { format: "es" }
});
