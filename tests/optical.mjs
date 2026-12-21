// Separate validation grid. Vary image size across the resize boundary, angle,
// stroke placement, shade and JPEG quality. Include invalid sheets as controls.
import { printedPhoto } from "./printedPhoto.mjs";
import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
execFileSync("pdftoppm", [
  "-singlefile",
  "-r",
  "154",
  "-png",
  "docs/triangles.pdf",
  out + "/independent",
]);
const src =
  "data:image/png;base64," +
  readFileSync(out + "/independent.png").toString("base64");
const server = await createServer({
  server: { host: "127.0.0.1", port: 4199 },
  logLevel: "error",
});
await server.listen();
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  await p.goto(server.resolvedUrls.local[0]);
  await p.evaluate(async () => {
    const { scanPhoto } = await import("/src/Slip.tsx");
    window.readPhoto = async (file) => (await scanPhoto(file)).readings;
  });
  const paper = printedPhoto(p, src);
  const log = [];
  const tune = [448, 560, 699, 700, 768, 960, 1280];
  for (const size of [...tune, 416, 480, 590, 675, 716, 840, 1080]) {
    const check = !tune.includes(size);
    for (let k = 0; k < 20; k++) {
      const variant = (check ? 45 : 25) + k;
      const angle = (check ? k * 83 + 7 : k * 137 + 11) % 360;
      const damage =
        k < 16 ? "" : ["open", "no-corner", "no-id", "two-ids"][k - 16];
      const jpg = await paper(angle, size, false, false, variant, damage);
      const reads = await p.evaluate(
        async (url) => window.readPhoto(await (await fetch(url)).blob()),
        "data:image/jpeg;base64," + jpg.toString("base64"),
      );
      const expected = damage
        ? []
        : Array.from({ length: 6 }, (_, id) => ({
            id,
            marks: [(id + variant) % 4, (id + 1) % 4],
            help: (id + variant) % 2 === 0 ? 1 : -1,
          }));
      const ids = new Set();
      const wrong = [],
        uncertain = [];
      for (const r of reads) {
        const want = expected[r.id];
        if (
          !want ||
          ids.has(r.id) ||
          r.marks.some((v, i) => v >= 0 && v !== want.marks[i]) ||
          (r.help !== -2 && r.help !== want.help)
        )
          wrong.push(r);
        else if (r.marks.some((v) => v < 0) || r.help === -2) uncertain.push(r);
        ids.add(r.id);
      }
      const missed = expected.filter((r) => !ids.has(r.id)).map((r) => r.id);
      log.push({
        grid: check ? "additional" : "development",
        size,
        angle,
        variant,
        damage,
        detected: reads.length,
        missed,
        wrong,
        uncertain,
      });
    }
    const group = log.filter((r) => r.size === size);
    console.log(
      size,
      "missed",
      group.flatMap((r) => r.missed).length,
      "wrong",
      group.flatMap((r) => r.wrong).length,
      "uncertain",
      group.flatMap((r) => r.uncertain).length,
    );
  }
  writeFileSync(out + "/validation.json", JSON.stringify(log, null, 2) + "\n");
  assert.equal(log.flatMap((x) => x.wrong).length, 0);
  for (const grid of ["development", "additional"]) {
    const rows = log.filter((x) => x.grid === grid);
    assert.equal(rows.filter((x) => x.damage).length, 28);
    const valid = rows.filter((x) => !x.damage);
    assert.equal(valid.length, 112);
    assert.ok(valid.flatMap((x) => [...x.missed, ...x.uncertain]).length <= 6);
  }
} finally {
  await b.close();
  await server.close();
}
