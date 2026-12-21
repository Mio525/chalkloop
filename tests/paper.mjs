// Test the new printable tear-off sheet in an offline browser, including actual
// PDF rasterization. Requires Poppler. The missing tab is covered digitally.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME || "chrome",
});
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    hasTouch: true,
  });
  p.setDefaultTimeout(6000);
  await p.context().setOffline(true);
  await p.goto(pathToFileURL("dist/Chalkloop.html").href + "#paper");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const ready = async () => p.locator(".stub img").first().waitFor();
  await ready();
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: out + "/paper-desktop.png" });
  const stubs = p.locator(".stub");
  for (const i of [0, 1, 2]) {
    const el = stubs.nth(i);
    if (i === 0) await el.press("Enter");
    if (i === 1) {
      const { x, y, width, height } = await el.boundingBox();
      await p.mouse.move(x + width / 2, y + height / 2);
      await p.mouse.down();
      await p.mouse.move(x + width / 2 + 10, y + height / 2 + 76, {
        steps: 15,
      });
      await p.mouse.up();
    }
    if (i === 2) await el.tap();
    await p.getByText("All 3 steps survived.").waitFor();
    assert.equal(
      await el.evaluate((el) => el.classList.contains("torn")),
      true,
    );
    await p.getByText(/329 bytes match/).waitFor();
    await click("Reset sheet");
  }
  console.log("PASS keyboard, drag, tap and all three torn tabs");
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [801, 820],
    [1024, 768],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    const layout = await p.evaluate(() => {
      const el = document.querySelector(".paper-actions button");
      const r = el.getBoundingClientRect();
      return (
        r.bottom <= innerHeight &&
        document
          .elementFromPoint(r.left + r.width / 2, r.bottom - 3)
          .closest("button") === el &&
        document.documentElement.scrollWidth === innerWidth
      );
    });
    assert.equal(layout, true, "primary action visible at " + width);
  }
  for (const width of [390, 1366]) {
    await p.setViewportSize({ width, height: 844 });
    await p.pdf({
      path: out + "/tear-sheet.pdf",
      format: "A4",
      printBackground: true,
    });
    assert.match(
      execFileSync("pdfinfo", [out + "/tear-sheet.pdf"], { encoding: "utf8" }),
      /Pages:\s+1\b/,
    );
  }
  execFileSync("pdftoppm", [
    "-singlefile",
    "-r",
    "180",
    "-png",
    out + "/tear-sheet.pdf",
    out + "/tear-source",
  ]);
  const raw =
    "data:image/png;base64," +
    readFileSync(out + "/tear-source.png").toString("base64");
  await click("Open lesson");
  const save = async () => {
    await click("Share lesson");
    const link = await p
      .getByRole("link", { name: "Save file" })
      .getAttribute("href");
    await click("Close");
    return link;
  };
  const sample = await save();
  for (let i = 0; i < 3; i++) {
    const base64 = await p.evaluate(
      async ({ raw, i }) => {
        const image = new Image();
        image.src = raw;
        await image.decode();
        const cv = document.createElement("canvas");
        cv.width = 1240;
        cv.height = 1754;
        const ctx = cv.getContext("2d");
        ctx.drawImage(image, 0, 0, cv.width, cv.height);
        ctx.fillStyle = "#b3a897";
        ctx.fillRect(68 + i * 369, 1020, 365, 710);
        return cv.toDataURL("image/jpeg", 0.89).split(",")[1];
      },
      { raw, i },
    );
    await p.getByLabel("Side a").press("ArrowRight");
    await click("Scan");
    await p.locator("#files").setInputFiles({
      name: "sheet.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from(base64, "base64"),
    });
    await p.getByText("Recovered from 2 of 3 codes").waitFor();
    assert.equal(await save(), sample);
    console.log("PASS print export with tab", i + 1, "covered, exact match");
  }
} finally {
  await browser.close();
}
