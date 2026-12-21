// Exercise the phone-only step selector and bottom dock with touch input.
import { chromium, webkit } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: process.env.CHROME || "chrome" } : {},
  );
  try {
    for (const [width, height] of [
      [320, 568],
      [360, 667],
      [390, 844],
      [430, 932],
      [768, 1024],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      });
      p.setDefaultTimeout(6500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.context().setOffline(true);
      await p.goto(pathToFileURL("dist/Chalkloop.html").href + "#paper");
      await p.evaluate(() => document.fonts.ready);
      const button = (name) => p.getByRole("button", { name, exact: true });
      const tap = async (name) => button(name).tap();
      await p.locator(".stub img").nth(2).waitFor();
      const visible = async (locator) => {
        assert.ok(
          await locator.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.left >= 0 &&
              r.right <= innerWidth + 1 &&
              r.top >= 0 &&
              r.bottom <= innerHeight &&
              el.contains(
                document.elementFromPoint(r.x + r.width / 2, r.bottom - 4),
              )
            );
          }),
          engine.name() + " " + width + " " + locator,
        );
      };
      await visible(button("Tear off code 1"));
      const initial = await p.locator(".stock").boundingBox();
      await tap("Tear off code 1");
      await button("Play recovered lesson").waitFor();
      const final = await p.locator(".stock").boundingBox();
      assert.ok(
        Math.abs(initial.y - final.y) < 10,
        "sheet moved at " + width + " by " + (final.y - initial.y),
      );
      await visible(button("Play recovered lesson"));
      await visible(button("Reset sheet"));
      await tap("Play recovered lesson");
      await p.locator(".chapters").tap();
      await p
        .getByRole("dialog")
        .getByRole("button", { name: /Compare the areas/ })
        .tap();
      await p.getByRole("button", { name: /Step 2 of 3/ }).waitFor();
      await tap("Next step");
      await p.getByLabel("Your answer").fill("25");
      await tap("Check answer");
      await tap("Try again");
      await p.getByLabel("Your answer").fill("5");
      await tap("Check answer");
      await p.getByText(/Correct!/).waitFor();
      for (const label of ["Edit", "Watch", "Paper", "Scan", "Library"]) {
        await visible(button(label));
        await tap(label);
        if (label === "Scan" || label === "Library") await tap("Close");
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth),
          width,
        );
      }
      assert.deepEqual(errors, []);
      await p.close();
      console.log("PASS", engine.name(), width, height);
    }
  } finally {
    await browser.close();
  }
}
