import test from "node:test";
import assert from "node:assert/strict";
import { pieces, mathHint, type Piece, type Point } from "../src/rearrange";

const eps = 1e-8;
function cross([ax, ay]: Point, [bx, by]: Point, [x, y]: Point) {
  return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
}
// Counterclockwise triangles have non-overlapping interiors if an edge
// separates them. Touching along a point or an entire edge is expected.
function edgeSeparates(p: Piece, q: Point[]) {
  return p.some((v, i) => q.every((w) => cross(v, p[(i + 1) % 3], w) <= eps));
}
test("every rearrangement preserves four rigid, disjoint triangles inside the square", () => {
  for (let a = 2; a <= 9; a++)
    for (let b = 2; b <= 9; b++) {
      const s = a + b;
      for (let tick = 0; tick <= 100; tick++) {
        const tiles = pieces(a, b, tick / 100);
        let remaining = s * s;
        for (const [i, p] of tiles.entries()) {
          for (const [x, y] of p)
            assert.ok(x >= -eps && x <= s + eps && y >= -eps && y <= s + eps);
          const edges = [a, Math.hypot(a, b), b];
          p.forEach(([x, y], k) => {
            const [u, v] = p[(k + 1) % 3];
            assert.ok(Math.abs(Math.hypot(u - x, v - y) - edges[k]) < eps);
          });
          const twiceArea = cross(...p);
          assert.ok(Math.abs(twiceArea - a * b) < eps);
          remaining -= twiceArea / 2;
          for (const q of tiles.slice(i + 1))
            assert.ok(
              edgeSeparates(p, q) || edgeSeparates(q, p),
              "overlap at " + [a, b, tick],
            );
        }
        assert.ok(Math.abs(remaining - (a * a + b * b)) < eps);
      }
    }
});
test("the opening gap is a square on c and both final squares are clear", () => {
  for (let a = 2; a <= 9; a++)
    for (let b = 2; b <= 9; b++) {
      const s = a + b;
      const center: Point[] = [
        [a, 0],
        [s, a],
        [b, s],
        [0, b],
      ];
      const small: Point[] = [
        [0, b],
        [a, b],
        [a, s],
        [0, s],
      ];
      const large: Point[] = [
        [a, 0],
        [s, 0],
        [s, b],
        [a, b],
      ];
      for (const p of pieces(a, b, 0)) assert.ok(edgeSeparates(p, center));
      for (const p of pieces(a, b, 1))
        assert.ok(edgeSeparates(p, small) && edgeSeparates(p, large));
      for (const [i, [x, y]] of center.entries()) {
        const [u, v] = center[(i + 1) % 4];
        assert.equal((u - x) ** 2 + (v - y) ** 2, a * a + b * b);
        assert.equal(
          cross(center[i], center[(i + 1) % 4], center[(i + 2) % 4]),
          a * a + b * b,
        );
      }
    }
});
test("hints distinguish area, addition, impossibly short sides and rounding", () => {
  assert.match(mathHint(3, 4, "25,00"), /area/);
  assert.match(mathHint(3, 4, "7"), /both legs/);
  assert.match(mathHint(3, 4, "4"), /longest/);
  assert.match(mathHint(2, 3, "3.605"), /Round/);
  assert.match(mathHint(3, 4, "five"), /Enter a number/);
});
