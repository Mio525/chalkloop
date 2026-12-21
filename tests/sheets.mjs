// Recreate the print workflow from the shipped PDF, with one code obscured.
// Requires Poppler's pdftoppm. No camera, server or network access is used.
import { chromium, webkit, firefox } from "playwright";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
execFileSync("pdftoppm", [
  "-r",
  "180",
  "-png",
  "-singlefile",
  "public/triangle.pdf",
  out + "/page",
]);
const sheet =
  "data:image/png;base64," + readFileSync(out + "/page.png").toString("base64");
const readers = { chrome: chromium, firefox, webkit };
const names = process.argv.slice(2);
const failures = [];
for (const name of names.length ? names : Object.keys(readers)) {
  const browser = await readers[name].launch(
    name === "chrome"
      ? {
          channel: process.env.CHROME || "chrome",
        }
      : {},
  );
  console.log(name, browser.version());
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    await page.context().setOffline(true);
    await page.goto(pathToFileURL("dist/Chalkloop.html").href + "#paper");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const file = async () => {
      await click("Share");
      const value = await page
        .getByRole("link", { name: "Save file" })
        .getAttribute("href");
      await click("Close");
      return value;
    };
    await click("Open lesson");
    const original = await file();
    const side = page.getByRole("slider", { name: "Side a" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let total = 0,
      pass = 0;
    for (const [height, angle, quality] of [
      [1600, 0, 0.95],
      [1280, 5, 0.8],
      [1440, -7, 0.77],
      [1920, 90, 0.85],
    ]) {
      for (let lost = 0; lost < 3; lost++) {
        const jpg = await page.evaluate(
          async ({ sheet, height, angle, quality, lost }) => {
            const img = new Image();
            img.src = sheet;
            await img.decode();
            const c = document.createElement("canvas");
            const w = Math.round((height * img.width) / img.height);
            c.width = angle === 90 ? height : Math.round(w * 1.13);
            c.height = angle === 90 ? w : Math.round(height * 1.1);
            const ctx = c.getContext("2d");
            ctx.fillStyle = "#736964";
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.translate(c.width / 2, c.height / 2);
            ctx.rotate((angle * Math.PI) / 180);
            ctx.scale(w / 432, height / 610);
            ctx.translate(-216, -305);
            ctx.drawImage(img, 0, 0, 432, 610);
            const [x, y] = [
              [46, 118],
              [233, 118],
              [46, 300],
            ][lost];
            ctx.fillStyle = "#f6e4a1";
            ctx.fillRect(x - 8, y - 7, 165, 165);
            const g = ctx.createLinearGradient(0, 0, 432, 610);
            g.addColorStop(0, "#342c2038");
            g.addColorStop(1, "#ffffff0a");
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 432, 610);
            return c.toDataURL("image/jpeg", quality).split(",")[1];
          },
          { sheet, height, angle, quality, lost },
        );
        if (name === "chrome" && height === 1280 && lost === 0)
          writeFileSync(out + "/covered-sheet.jpg", Buffer.from(jpg, "base64"));
        await side.press("ArrowRight");
        assert.equal(await side.inputValue(), "4");
        await click("Scan");
        const t = Date.now();
        await page.locator("#files").setInputFiles({
          name: "page.jpg",
          mimeType: "image/jpeg",
          buffer: Buffer.from(jpg, "base64"),
        });
        total++;
        try {
          await page
            .getByRole("dialog")
            .waitFor({ state: "hidden", timeout: 5000 });
          assert.equal(await side.inputValue(), "3");
          await page
            .getByText("Recovered from 2 of 3 codes")
            .waitFor({ timeout: 1200 });
          if (name === "chrome" && height === 1280 && lost === 0) {
            await page
              .getByRole("button", { name: "Replay step", exact: true })
              .waitFor();
            await page.screenshot({ path: out + "/sheet-recovered.png" });
          }
          assert.equal(await file(), original);
          console.log("PASS", height, angle, lost + 1, Date.now() - t, "ms");
          pass++;
        } catch (e) {
          console.log("FAIL", height, angle, lost + 1, e.message.slice(0, 80));
          if (await page.getByRole("dialog").isVisible()) await click("Close");
          await click("Reset sides");
        }
      }
    }
    console.log("Recovered", pass, "of", total, "whole sheets");
    if (pass !== total) failures.push({ name, pass, total });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
assert.deepEqual(failures, []);
