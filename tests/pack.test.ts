import test from "node:test";
import assert from "node:assert/strict";
import { encode, decode, Collector, frames } from "../src/pack";
import { blank, sample, simplify, triangleLesson } from "../src/lesson";
import QR from "qrcode";
import jsQR from "jsqr";
function read(code: string) {
  const qr = QR.create(code, { errorCorrectionLevel: "M" }).modules,
    scale = 5,
    size = (qr.size + 8) * scale;
  const rgba = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const r = Math.floor(y / scale) - 4,
        c = Math.floor(x / scale) - 4,
        i = (y * size + x) * 4;
      if (r >= 0 && c >= 0 && r < qr.size && c < qr.size && qr.get(r, c))
        rgba.fill(0, i, i + 3);
    }
  return jsQR(rgba, size, size)?.data;
}
for (const lesson of [
  blank("Square • 25 cm²"),
  sample,
  triangleLesson(7, 9),
  {
    title: "Long lesson",
    steps: Array.from({ length: 30 }, (_, i) => ({
      ...sample.steps[0],
      note: Array.from({ length: 64 }, (_, j) => Math.sin(j * i))
        .join("")
        .slice(0, 280),
    })),
  },
]) {
  const code = encode(lesson),
    packets = frames(code);
  test(lesson.title + " / " + packets.length + " frames", () => {
    console.log(
      JSON.stringify(lesson).length,
      atob(code.split(".")[2]).length,
      "bytes after compression",
    );
    assert.deepEqual(decode(code), lesson);
    assert.ok(packets.length >= 3);
    for (const frame of packets) assert.equal(read(frame), frame);
    for (let miss = 0; miss < packets.length; miss++) {
      const c = new Collector(),
        left = packets.filter((_, i) => i !== miss).reverse();
      assert.equal(c.add(left[0]), undefined);
      let result;
      for (const p of left) result = c.add(p);
      assert.deepEqual(result, lesson);
    }
  });
}
test("reject invalid and mixed packets", () => {
  const c = new Collector(),
    p = frames(encode(sample));
  c.add(p[0]);
  assert.throws(() => c.add(frames(encode(blank("Different")))[1]));
  assert.throws(() => c.add("junk"));
  assert.throws(() =>
    c.add(
      p[1].replace(
        /\.[^.]+$/,
        (s) => "." + (s[1] === "a" ? "b" : "a") + s.slice(2),
      ),
    ),
  );
  assert.throws(() => encode({ ...sample, steps: [] }));
  assert.throws(() => decode("CL1.12345678.AA=="));
});
test("simplify preserves turns", () =>
  assert.deepEqual(
    simplify([0, 0, 4, 0, 10, 0, 10, 10]),
    [0, 0, 10, 0, 10, 10],
  ));
test("all 64 slider pairs preserve their geometry and answer after recovery", () => {
  for (let a = 2; a <= 9; a++)
    for (let b = 2; b <= 9; b++) {
      const lesson = triangleLesson(a, b);
      const pieces = frames(encode(lesson));
      const c = new Collector();
      let restored;
      for (const piece of pieces.slice(1)) restored = c.add(piece);
      assert.deepEqual(restored, lesson);
      assert.equal(
        Number(restored!.steps[2].quiz!.answer),
        Math.round(Math.hypot(a, b) * 100) / 100,
      );
    }
});
