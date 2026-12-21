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
      [320, 568],
      [390, 844],
      [1366, 900],
    ]) {
      const page = await b.newPage({
        viewport: { width, height },
        hasTouch: true,
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(6500);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const button = (name) =>
        page.getByRole("button", { name, exact: typeof name === "string" });
      const tap = (name) => button(name).tap();
      const screen = async (n) => {
        await page.evaluate(() => document.fonts.ready);
        assert.ok(
          await page
            .locator("dialog")
            .evaluate((el) => el.clientWidth >= el.scrollWidth - 1),
          n,
        );
        if (engine === chromium)
          await page.screenshot({
            path: out + "/library-" + width + "-" + n + ".png",
          });
      };
      await page.goto(
        process.env.PUBLIC_APP || pathToFileURL("dist/Chalkloop.html").href,
      );
      await page
        .locator("dialog")
        .getByText("Offline ready")
        .filter({ visible: true })
        .first()
        .waitFor();
      await page.context().setOffline(true);
      await page.reload();
      await button("Try a sample class").waitFor();
      await screen("start");
      const bounds = await button("Try a sample class").boundingBox();
      assert.ok(bounds.y + bounds.height <= height);
      await tap("Try a sample class");
      await screen("question");
      await tap("Read sample photo");
      await tap("Review 6 answers");
      await tap("Check again");
      await tap("Read sample photo");
      await tap("Review 6 answers");
      await screen("requests");
      await page.locator(".request-list summary").first().tap();
      await tap("Mark as discussed · Group 1, slip 1");
      await page.getByText("1 of 2 discussed").waitFor();
      await tap("Exit demo");
      await tap(/Adding fractions/);
      await screen("pick");
      await tap("Take-home lesson");
      await tap("Class check");
      await tap("All lessons");
      await tap("Whiteboard");
      await tap("Back to Chalkloop lessons");
      await tap(/Right triangles/);
      await page.keyboard.press("Escape");
      await button("Try a sample class").waitFor();
      assert.deepEqual(errors, []);
      console.log(
        "PASS",
        engine.name(),
        width,
        "library, offline sample, lesson, home, board and keyboard return",
      );
      await page.close();
    }
  } finally {
    await b.close();
  }
}
