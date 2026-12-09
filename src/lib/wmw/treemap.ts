/** Squarified treemap layout (Bruls, Huizing, van Wijk). Pure and deterministic. */

export type TreemapItem = { id: string; value: number };
export type TreemapTile = {
  id: string;
  value: number;
  x: number;
  y: number;
  w: number;
  h: number;
};

function worstRatio(areas: number[], side: number): number {
  const sum = areas.reduce((a, b) => a + b, 0);
  const max = Math.max(...areas);
  const min = Math.min(...areas);
  return Math.max(
    (side * side * max) / (sum * sum),
    (sum * sum) / (side * side * min),
  );
}

/** Tiles fill width × height; non-positive values are skipped. */
export function squarify(
  items: TreemapItem[],
  width: number,
  height: number,
): TreemapTile[] {
  const positive = items
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
  const tiles: TreemapTile[] = [];
  if (positive.length === 0 || width <= 0 || height <= 0) return tiles;

  let rest = positive;
  let total = rest.reduce((sum, item) => sum + item.value, 0);
  let x = 0;
  let y = 0;
  let w = width;
  let h = height;

  while (rest.length > 0) {
    const side = Math.min(w, h);
    const scale = (w * h) / total;
    const areas = (n: number) =>
      rest.slice(0, n).map((item) => item.value * scale);
    let n = 1;
    while (
      n < rest.length &&
      worstRatio(areas(n + 1), side) <= worstRatio(areas(n), side)
    ) {
      n += 1;
    }
    const row = rest.slice(0, n);
    const rowValue = row.reduce((sum, item) => sum + item.value, 0);
    const thickness = (rowValue * scale) / side;
    let offset = 0;
    for (const item of row) {
      const length = (item.value * scale) / thickness;
      tiles.push(
        w >= h
          ? { ...item, x, y: y + offset, w: thickness, h: length }
          : { ...item, x: x + offset, y, w: length, h: thickness },
      );
      offset += length;
    }
    if (w >= h) {
      x += thickness;
      w -= thickness;
    } else {
      y += thickness;
      h -= thickness;
    }
    total -= rowValue;
    rest = rest.slice(n);
  }
  return tiles;
}
