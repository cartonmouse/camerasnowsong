const ratio = photo => photo.width / photo.height || 1;
const desktopColumns = 4;

// 按原始宽高比分行，同行照片等高，保持后台排序与键盘顺序一致。
export function layoutRows(photos, width, compact) {
  const fixedColumns = compact && width >= 900;
  const target = width < 560 ? (compact ? 2.9 : 1.5)
    : width < 950 ? (compact ? 4.4 : 2.95) : 4.15;
  const rows = [];
  let row = [];
  let sum = 0;
  for (const photo of photos) {
    const aspect = ratio(photo);
    const nextRow = fixedColumns ? row.length === desktopColumns : sum + aspect / 2 > target;
    if (row.length && nextRow) {
      rows.push({ row, sum });
      row = [];
      sum = 0;
    }
    row.push(photo);
    sum += aspect;
  }
  // 不足一行时按剩余张数留白，避免竖幅照片比上一行更高。
  let fraction = 1;
  if (fixedColumns && row.length < desktopColumns) {
    fraction = row.length / desktopColumns;
    if (rows.length) fraction = Math.min(fraction, sum / rows.at(-1).sum);
  } else if (!fixedColumns && sum < target * 0.72) {
    fraction = sum / target;
  }
  if (row.length) rows.push({ row, fraction });
  return rows.map(({ row, fraction = 1 }) => ({
    row,
    columns: row.map(photo => `minmax(0, ${ratio(photo)}fr)`).join(" "),
    fraction
  }));
}
