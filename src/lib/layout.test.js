import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { layoutRows } from "./layout.js";
import { albumUrl, readRoute } from "./routes.js";

const styles = readFileSync("src/styles.css", "utf8");
const photos = JSON.parse(readFileSync("src/data/photos.json", "utf8"));

for (const [width, compact] of [[320, false], [1200, false], [1200, true]]) {
  const rows = layoutRows(photos, width, compact);
  assert.deepEqual(rows.flatMap(item => item.row), photos, "preserve order and every photo");
  for (const { row, columns, fraction } of rows) {
    assert.ok(fraction > 0 && fraction <= 1, "rows fit inside the gallery");
    const ratios = Array.from(columns.matchAll(/([\d.]+)fr/g), match => Number(match[1]));
    assert.deepEqual(ratios, row.map(photo => photo.width / photo.height || 1), "equal heights without cropping");
  }
}

assert.deepEqual(readRoute("#/portfolio"), { page: "portfolio", view: "album", filter: "all" });
assert.deepEqual(readRoute(albumUrl("故宫 / 角楼")), { page: "portfolio", view: "album", filter: "故宫 / 角楼" });
assert.deepEqual(readRoute("#/portfolio/topic/人文"), { page: "portfolio", view: "topic", filter: "人文" });

const realImageRule = styles.match(/\.photo-card img\s*\{[^}]+\}/s)?.[0] || "";
assert.match(realImageRule, /height:\s*auto;/, "real photos should keep intrinsic aspect ratio");
assert.doesNotMatch(realImageRule, /aspect-ratio:/, "real photos should not be forced into a fixed aspect ratio");

const heroSource = readFileSync("src/components/Hero.jsx", "utf8");
assert.match(styles, /\.hero-frame img\s*\{[^}]*object-fit:\s*cover;/, "a cover fills the frame without stretching");
assert.match(heroSource, /onSelect\(photo, photos\)/, "a cover opens the uncropped image");
assert.match(styles, /\.photo-grid, \.album-grid\s*\{[^}]*display:\s*grid;/, "gallery uses row-major ordering");
assert.doesNotMatch(styles, /column-count:/, "photo grid should not use column-count masonry ordering");

const appSource = readFileSync("src/App.jsx", "utf8");
const footerSource = readFileSync("src/components/Footer.jsx", "utf8");
assert.match(appSource, /<Footer \/>/, "site should render a footer on every page");
assert.match(footerSource, /All photographs and text are reserved/, "footer should include a concise copyright notice");
assert.match(footerSource, /未经许可/, "footer should tell visitors reuse requires permission");

const lightboxImageRule = styles.match(/\.lightbox-panel img\s*\{[^}]+\}/s)?.[0] || "";
assert.match(lightboxImageRule, /width:\s*auto;/, "opened photos should keep natural width when constrained by viewport");
assert.match(lightboxImageRule, /height:\s*auto;/, "opened photos should keep natural height when constrained by viewport");
assert.match(lightboxImageRule, /max-height:/, "opened photos should fit within the viewport height");
assert.match(lightboxImageRule, /object-fit:\s*contain;/, "opened photos should show the complete image without cropping");
assert.match(styles, /\.lightbox\s*\{[^}]*height:\s*100dvh;/, "viewer uses visible viewport height");
assert.match(styles, /\.lightbox-copy\s*\{[^}]*overflow:\s*auto;/, "photo details should scroll instead of being clipped");

const photoImageSource = readFileSync("src/components/PhotoImage.jsx", "utf8");
assert.match(photoImageSource, /width=\{width \|\| undefined\}/, "photo images should include width to reserve layout space");
assert.match(photoImageSource, /height=\{height \|\| undefined\}/, "photo images should include height to reserve layout space");
assert.match(photoImageSource, /loading=\{eager \? "eager" : "lazy"\}/, "gallery images should lazy-load by default");
assert.match(photoImageSource, /decoding="async"/, "photo images should decode asynchronously");

console.log("layout rules ok");
