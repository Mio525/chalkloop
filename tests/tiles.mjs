import { chromium, webkit, firefox } from "playwright";
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
for (const engine of process.env.PUBLIC_APP
  ? [chromium]
  : [chromium, webkit, firefox]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: "chrome" } : {},
  );
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(6000);
    const url =
      process.env.PUBLIC_APP || pathToFileURL("dist/Chalkloop.html").href;
    if (process.env.PUBLIC_APP) {
      await p.goto(url + "#tiles");
      await p
        .getByText("Ready offline", { exact: true })
        .waitFor({ state: "attached" });
      await p.context().setOffline(true);
      await p.reload();
    } else {
      await p.context().setOffline(true);
      await p.goto(url + "#tiles");
    }
    assert.match(await p.title(), /Chalkloop/);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const snap = async (n) => {
      assert.equal(await p.locator(".tile-panel .moving-tile").count(), 25);
      assert.ok(
        await p
          .locator("dialog[open]")
          .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      );
      if (engine === chromium)
        await p.screenshot({ path: out + "/tiles-" + n + ".png" });
    };
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [1366, 820],
    ]) {
      await p.setViewportSize({ width, height });
      await btn("Move the tiles").waitFor();
      await snap(width + "-start");
      await btn("Move the tiles").tap();
      await btn("Count one edge").waitFor();
      await snap(width + "-filled");
      const points = await p.locator(".moving-tile").evaluateAll((list) =>
        list.map((el) => {
          const m = new DOMMatrix(getComputedStyle(el).transform);
          return [m.e, m.f, m.a, m.b];
        }),
      );
      const cells = points.map(([x, y, a, b]) => {
        assert.ok(Math.abs(a - 0.8) < 0.001 && Math.abs(b + 0.6) < 0.001);
        const i = (16 * x - 12 * (y - 60)) / 400,
          j = (12 * x + 16 * (y - 60)) / 400;
        assert.ok(
          Number.isInteger(i) &&
            Number.isInteger(j) &&
            i >= 0 &&
            j >= 0 &&
            i < 5 &&
            j < 5,
        );
        return 5 * j + i;
      });
      assert.equal(new Set(cells).size, 25);
      assert.deepEqual(cells.slice(0, 5), [0, 1, 2, 3, 4]);
      await btn("Count one edge").tap();
      await p.getByText(/A 5-by-5 square fits/).waitFor();
      assert.equal(await p.locator(".moving-tile text").count(), 5);
      await snap(width + "-edge");
      await btn("Try again").tap();
    }
    await btn("Back to Chalkloop").click();
    await btn("Try a sample class").click();
    await btn("Read sample photo").click();
    await btn("Review 6 answers").click();
    await btn("Move the 25 tiles").click();
    await btn("Move the tiles").press("Enter");
    await btn("Count one edge").press("Enter");
    await p.keyboard.press("Escape");
    await btn("Move the 25 tiles").waitFor();
    assert.ok(
      await btn("Move the 25 tiles").evaluate(
        (el) => document.activeElement === el,
      ),
    );
    await btn("Check again").click();
    await btn("Read sample photo").click();
    await btn("Review 6 answers").click();
    await p.getByText("2 students asked for help").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "PASS 25 unique cells, five edge tiles, mobile, desktop, offline, classroom return",
    );
  } finally {
    await browser.close();
  }
}
