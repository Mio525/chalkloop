// Physical coordinates shared by the SVG printer and optical reader.
export const choiceX = [100, 180, 260, 340],
  rowY = [106, 178];
export const idX = [100, 140, 180, 220, 260, 300];
export const helpX = 345,
  helpY = 228;
export type Reading = {
  help?: number;
  id: number;
  marks: [number, number];
  frame?: Point[];
};
export const blank = -1,
  uncertain = -2;
type Point = [number, number];
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Perspective map from a unit square to a convex quadrilateral.
export function project([a, b, c, d]: Point[]) {
  const dx = b[0] - c[0],
    dy = b[1] - c[1],
    ex = d[0] - c[0],
    ey = d[1] - c[1];
  const tx = a[0] - b[0] + c[0] - d[0],
    ty = a[1] - b[1] + c[1] - d[1];
  const det = dx * ey - dy * ex;
  if (Math.abs(det) < 1000) return;
  const g = (tx * ey - ty * ex) / det,
    h = (dx * ty - dy * tx) / det;
  return (x: number, y: number): Point => {
    const u = x / 400,
      v = y / 260,
      z = 1 + u * g + v * h;
    const s = 1 - u - v,
      t = u * (1 + g),
      r = v * (1 + h);
    return [
      (a[0] * s + t * b[0] + r * d[0]) / z,
      (a[1] * s + t * b[1] + r * d[1]) / z,
    ];
  };
}
function decodeBox(
  points: Point[],
  gray: Uint8Array,
  w: number,
  h: number,
): Reading | undefined {
  for (let i = 0; i < 4; i++) {
    const q = points.slice(i).concat(points.slice(0, i));
    const ratio = dist(q[0], q[1]) / dist(q[0], q[3]);
    if (ratio < 1.06 || ratio > 2.3) continue;
    const map = project(q);
    if (!map) continue;
    function light(x: number, y: number, r = 4) {
      let total = 0,
        n = 0;
      for (let j = -r; j <= r; j += 2)
        for (let k = -r; k <= r; k += 2) {
          const [a, b] = map!(x + k, y + j);
          const col = Math.round(a),
            row = Math.round(b);
          if (col < 0 || row < 0 || col >= w || row >= h) return NaN;
          total += gray[row * w + col];
          n++;
        }
      return total / n;
    }
    const dark = light(32, 32, 7),
      white = light(32, 228, 6);
    if (
      !(white - dark > 80) ||
      light(368, 228) < dark + 65 ||
      light(368, 32) < dark + 65
    )
      continue;
    // Blur can move a fitted corner by a pixel. Probe across the eight-unit
    // stroke, staying inside its middle half. Require support on every side.
    const edges = [0, 0, 0, 0];
    const threshold = (white + dark) / 2;
    for (let j = 1; j <= 9; j++) {
      for (const [side, [x, y, dx, dy]] of [
        [4, 26 * j, 2, 0],
        [396, 26 * j, 2, 0],
        [40 * j, 4, 0, 2],
        [40 * j, 256, 0, 2],
      ].entries()) {
        if (
          light(x, y, 1) < threshold ||
          light(x - dx, y - dy, 1) < threshold ||
          light(x + dx, y + dy, 1) < threshold
        )
          edges[side]++;
      }
    }
    // A majority on each edge and at least 30 of the 36 stations overall.
    if (edges.some((n) => n < 5) || edges.reduce((a, b) => a + b, 0) < 30)
      continue;
    const ids = idX.map((x) => light(x, 228, 5));
    const active = ids.filter((v) => v < (white + dark) / 2);
    if (
      active.length !== 1 ||
      ids.some(
        (v) => !Number.isFinite(v) || Math.abs(v - (white + dark) / 2) < 20,
      )
    )
      continue;
    const marks = rowY.map((y) => {
      const levels = choiceX.map((x) => {
        // Compare each pencil mark with the paper right beside it.
        const bg = (light(x - 29, y, 3) + light(x + 29, y, 3)) / 2;
        const v = light(x, y, 10);
        return (bg - v) / Math.max(60, bg - dark);
      });
      if (levels.some((x) => !Number.isFinite(x))) return uncertain;
      const picks = levels.filter((x) => x > 0.15);
      if (!picks.length) return blank;
      if (picks.length !== 1 || picks[0] < 0.48) return uncertain;
      return levels.indexOf(picks[0]);
    }) as [number, number];
    // An optional H is independent of both answers. Old slips leave this patch blank.
    const paper =
      (light(helpX, helpY - 21, 2) + light(helpX + 20, helpY, 2)) / 2;
    const shade = (paper - light(helpX, helpY, 7)) / Math.max(60, paper - dark);
    const help = shade < 0.15 ? blank : shade >= 0.5 ? 1 : uncertain;
    // Preserve the orientation found from the corner marker for visual review.
    return { id: ids.indexOf(active[0]), marks, help, frame: q };
  }
}

// A flood fill isolates each heavy black frame. Find opposite corners,
// then the extrema on each side of that diagonal. A slip can be rotated.
export function readSlips({ data, width: w, height: h }: ImageData) {
  const n = w * h,
    gray = new Uint8Array(n),
    mask = new Uint8Array(n),
    queue = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    gray[i] = (data[4 * i] + 2 * data[4 * i + 1] + data[4 * i + 2]) >> 2;
    mask[i] = gray[i] < 137 ? 1 : 0;
  }
  const slips: Reading[] = [];
  for (let i = 0; i < n; i++) {
    if (!mask[i]) continue;
    let len = 1,
      x0 = w,
      y0 = h,
      x1 = 0,
      y1 = 0;
    mask[i] = 0;
    queue[0] = i;
    const push = (k: number) => {
      if (mask[k]) {
        queue[len++] = k;
        mask[k] = 0;
      }
    };
    for (let j = 0; j < len; j++) {
      const pos = queue[j],
        x = pos % w,
        y = Math.floor(pos / w);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x) push(pos - 1);
      if (x < w - 1) push(pos + 1);
      push(pos - w);
      push(pos + w);
    }
    const area = (x1 - x0) * (y1 - y0);
    if (
      len < 350 ||
      x1 - x0 < 78 ||
      y1 - y0 < 78 ||
      len > area * 0.35 ||
      len < area * 0.021
    )
      continue;
    function extreme(score: (x: number, y: number) => number): Point {
      let best = -Infinity,
        a = 0,
        b = 0;
      for (let j = 0; j < len; j++) {
        const x = queue[j] % w,
          y = Math.floor(queue[j] / w),
          v = score(x, y);
        if (v > best) {
          best = v;
          a = x;
          b = y;
        }
      }
      return [a, b];
    }
    const far = ([u, v]: Point) =>
      extreme((x, y) => (x - u) ** 2 + (y - v) ** 2);
    const a = far([(x0 + x1) / 2, (y0 + y1) / 2]),
      c = far(a);
    const cross = (x: number, y: number) =>
      (c[0] - a[0]) * (y - a[1]) - (c[1] - a[1]) * (x - a[0]);
    const b = extreme((x, y) => -cross(x, y)),
      d = extreme(cross);
    if (Math.min(dist(a, b), dist(b, c), dist(c, d), dist(d, a)) < 68) continue;
    const card = decodeBox([a, b, c, d], gray, w, h);
    if (card) slips.push(card);
  }
  return slips;
}
