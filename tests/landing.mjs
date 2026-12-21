import { chromium, webkit, firefox } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
for (const engine of process.env.PUBLIC_APP
  ? [chromium]
  : [chromium, webkit, firefox]) {
  const b = await engine.launch(
    engine === chromium ? { channel: "chrome" } : {},
  );
  try {
    for (const [width, height] of [
      [390, 844],
      [1366, 900],
      [320, 568],
      [768, 1024],
    ]) {
      const p = await b.newPage({
        viewport: { width, height },
        reducedMotion: "no-preference",
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(4500);
      await p.goto(
        process.env.PUBLIC_APP || pathToFileURL("dist/Chalkloop.html").href,
      );
      const btn = (name) => p.getByRole("button", { name, exact: true });
      const start = btn("Try a sample class"),
        play = btn("Replay slip animation");
      await start.waitFor();
      await p.evaluate(() => document.fonts.ready);
      const shot = async (tag) => {
        if (engine === chromium)
          await p.screenshot({
            path: out + "/landing-" + width + "-" + tag + ".png",
          });
      };
      const at = async (ms) =>
        p.locator(".welcome").evaluate((el, time) => {
          const animations = el.getAnimations({ subtree: true });
          for (const a of animations) {
            a.pause();
            a.currentTime = time;
          }
          const box = el.getBoundingClientRect();
          return {
            count: animations.length,
            width: el.scrollWidth,
            visible: el.clientWidth,
            labels: [...el.querySelectorAll(".scan-label")].every((n) => {
              const r = n.getBoundingClientRect();
              return (
                r.left >= box.left &&
                r.right <= box.right &&
                r.top >= box.top &&
                r.bottom <= box.bottom
              );
            }),
          };
        }, ms);
      const before = await start.boundingBox();
      assert.ok(before.y + before.height <= height);
      for (const time of [140, 1370, 2300, 3550]) {
        const status = await at(time);
        assert.ok(status.count >= 8, JSON.stringify(status));
        assert.ok(status.labels);
        if (width === 390 || time === 3550) await shot(time);
      }
      const offset = await p.evaluate(() => {
        const center = (sel) => {
          const r = document.querySelector(sel).getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height / 2];
        };
        const [x, y] = center(".request-ink"),
          [a, b] = center(".request-ring");
        return Math.hypot(x - a, y - b);
      });
      assert.ok(offset < 1, "Help marker missed the circle by " + offset);
      assert.deepEqual(await start.boundingBox(), before);
      await play.click();
      await p.waitForFunction(() =>
        document
          .querySelector(".front-slip")
          .getAnimations()
          .some((a) => a.playState === "running"),
      );
      await start.click();
      await btn("Exit demo").click();
      await p.emulateMedia({ reducedMotion: "reduce" });
      await play.waitFor({ state: "hidden" });
      assert.equal((await at(0)).count, 0);
      assert.deepEqual(errors, []);
      console.log(
        "PASS",
        engine.name(),
        width,
        "motion, replay, immediate launch, reduced motion",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
}
