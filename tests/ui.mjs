import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { preview } from "vite";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
const server = await preview({
  preview: { port: 4189, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.CHROME || "chrome",
});
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
const errors = [];
async function page(
  width,
  height,
  url = pathToFileURL("dist/Chalkloop.html").href,
) {
  const p = await browser.newPage({ viewport: { width, height } });
  p.setDefaultTimeout(4500);
  p.on("requestfailed", (r) => console.log("failed", r.url(), r.failure()));
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e);
  });
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) {
      errors.push(m.text());
      console.log(m.text());
    }
  });
  if (url.startsWith("file:")) await p.context().setOffline(true);
  await p.goto(url);
  await p.getByText("Ready offline", { exact: true }).waitFor();
  await p.evaluate(() => document.fonts.ready);
  assert.match(await p.title(), /Chalkloop/);
  assert.ok(await p.getByRole("heading", { level: 1 }).isVisible());
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    width,
  );
  return p;
}
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
try {
  const source = await page(1488, 1058);
  await source.screenshot({ path: out + "/moon.png" });
  await click(source, "Share lesson");
  await click(source, "Test a missing code");
  for (let i = 1; i <= 5; i++) {
    if (i > 1) {
      await click(source, "Restore code " + (i - 1));
      await click(source, "Hide code " + i);
    }
    await click(source, "Recover lesson");
    await source.getByText("Exact match").waitFor();
    if (i === 2) await source.screenshot({ path: out + "/moon-recovery.png" });
  }
  await click(source, "Back to sharing");
  await click(source, "Close");
  await click(source, "Share lesson");
  await source.pdf({ path: out + "/moon-codes.pdf", format: "A4" });
  await click(source, "Close");
  await click(source, "My lessons");
  await click(source, "The Pythagorean theorem");
  await source.getByRole("button", { name: /Apply the formula/ }).click();
  await source.screenshot({ path: out + "/desktop.png" });
  await click(source, "Share lesson");
  await source.pdf({ path: out + "/codes.pdf", format: "A4" });
  const frames = [];
  for (let i = 0; i < 3; i++) {
    const src = await source.locator(".qr").getAttribute("src");
    const buffer = Buffer.from(src.split(",")[1], "base64");
    frames.push({ name: i + ".png", mimeType: "image/png", buffer });
    writeFileSync(out + "/code-" + i + ".png", buffer);
    await click(source, "Next code");
  }
  await click(source, "Close");
  if (process.env.PRINT_PROOF) {
    const proof = await page(1024, 768);
    await click(proof, "Scan");
    await proof
      .locator("#files")
      .setInputFiles(
        [0, 2, 3, 4].map((i) => process.env.PRINT_PROOF + "/moon" + i + ".png"),
      );
    await proof.getByRole("button", { name: "Watch", pressed: true }).waitFor();
    await click(proof, "Scan");
    await proof
      .locator("#files")
      .setInputFiles(
        [1, 2].map((i) => process.env.PRINT_PROOF + "/tri" + i + ".png"),
      );
    await proof
      .getByRole("heading", { name: "The Pythagorean theorem" })
      .waitFor();
    console.log(
      "PASS import from PDF raster crops with one missing frame each",
    );
  }
  const p = await page(390, 844, "http://127.0.0.1:4189/");
  await p.context().setOffline(true);
  await p.reload();
  await p.getByText("Ready offline", { exact: true }).waitFor();
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: out + "/mobile.png", fullPage: true });
  for (const name of ["moon", "triangle"]) {
    const magic = await p.evaluate(async (file) => {
      const res = await fetch(file, { mode: "same-origin" });
      return (await res.text()).slice(0, 5);
    }, name + ".pdf");
    assert.equal(magic, "%PDF-");
  }
  await click(p, "Scan");
  await p.locator("#files").setInputFiles([frames[2]]);
  await p.getByText("1 of 2 collected").waitFor();
  await p.locator("#files").setInputFiles([frames[0]]);
  await click(p, "Next step");
  await click(p, "Next step");
  await p.getByPlaceholder("Your answer").fill("5");
  await click(p, "Check answer");
  await p.getByText(/Correct!/).waitFor();
  await p.waitForTimeout(1950);
  await p.screenshot({ path: out + "/answer.png", fullPage: true });
  await click(p, "New lesson");
  await p.getByLabel("Lesson title").fill("Geometry • Circle & line");
  await click(p, "Create lesson");
  let box = await p.locator(".canvas").boundingBox();
  await p.mouse.move(box.x + 15, box.y + 15);
  await p.mouse.down();
  await p.mouse.move(box.x + 98, box.y + 85, { steps: 15 });
  await p.mouse.up();
  assert.equal(await p.locator("polyline").count(), 1);
  await click(p, "Undo");
  assert.equal(await p.locator("polyline").count(), 0);
  await click(p, "Redo");
  await click(p, "Text");
  await p.locator(".canvas").click();
  await p.getByLabel("Board text").fill("Side a");
  await click(p, "Save");
  await click(p, "Circle");
  await p.mouse.move(box.x + 140, box.y + 45);
  await p.mouse.down();
  await p.mouse.move(box.x + 158, box.y + 45);
  await p.mouse.up();
  assert.equal(await p.locator(".canvas circle").count(), 1);
  await click(p, "Add step");
  await p.getByLabel("Step name").fill("Find x");
  await click(p, "Save");
  await click(p, "Add question");
  await p.getByLabel("Question", { exact: true }).fill("2 + 2?");
  await p.getByLabel("Correct answer").fill("4");
  await click(p, "Save");
  await p.reload();
  await p.getByText("Geometry • Circle & line", { exact: true }).waitFor();
  await click(p, "Watch");
  await click(p, "Next step");
  await p.getByPlaceholder("Your answer").fill("3");
  await click(p, "Check answer");
  await p.getByText(/Compare your answer/).waitFor();
  await click(p, "Try again");
  await p.getByPlaceholder("Your answer").waitFor();
  // Prove the actual exported QR images work for a unique, freshly edited lesson.
  await click(p, "Edit");
  await click(p, "Share");
  const originalFile = await p
    .getByRole("link", { name: "Save file" })
    .getAttribute("href");
  const custom = [];
  const count = await p.locator(".paper figure").count();
  assert.ok(count >= 3);
  for (let i = 0; i < count; i++) {
    const data = await p.locator(".qr").getAttribute("src");
    custom.push({
      name: i + ".png",
      mimeType: "image/png",
      buffer: Buffer.from(data.split(",")[1], "base64"),
    });
    await click(p, "Next code");
  }
  await click(p, "Test a missing code");
  await click(p, "Hide code 2");
  assert.ok(
    await p.getByRole("button", { name: "Recover lesson" }).isDisabled(),
  );
  await click(p, "Restore code 2");
  await click(p, "Recover lesson");
  await p.getByText("Exact match").waitFor();
  await p.screenshot({ path: out + "/recovery-mobile.png" });
  await click(p, "Replay copy");
  await click(p, "Next step");
  await p.getByPlaceholder("Your answer").fill("4");
  await click(p, "Check answer");
  await p.getByText(/Correct!/).waitFor();
  const fresh = await page(1280, 900);
  await click(fresh, "Scan");
  await fresh.locator("#files").setInputFiles(custom.slice(1).reverse());
  await fresh
    .getByRole("heading", { name: "Geometry • Circle & line" })
    .waitFor();
  await click(fresh, "Share lesson");
  assert.equal(
    await fresh.getByRole("link", { name: "Save file" }).getAttribute("href"),
    originalFile,
  );
  await click(fresh, "Test a missing code");
  await click(fresh, "Recover lesson");
  await fresh.getByText("Exact match").waitFor();
  await fresh.screenshot({ path: out + "/recovery.png" });
  console.log(
    "PASS new lesson through isolated offline profiles, exact exported bytes, interactive erasure and replay",
  );
  // A tilted, reduced QR sequence sent through the actual video decoder.
  const cam = await page(1280, 900);
  await click(cam, "New lesson");
  await cam.getByLabel("Lesson title").fill("Waiting for lesson");
  await click(cam, "Create lesson");
  await cam.evaluate(
    async (urls) => {
      const canvas = document.createElement("canvas");
      canvas.width = 960;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      const images = await Promise.all(
        urls.map(async (src) => {
          let im = new Image();
          im.src = src;
          await im.decode();
          return im;
        }),
      );
      const stream = canvas.captureStream(15);
      const id = setInterval(() => {
        ctx.fillStyle = "#777";
        ctx.fillRect(0, 0, 960, 720);
        ctx.save();
        ctx.translate(480, 360);
        ctx.rotate(0.08);
        ctx.drawImage(images[window.nextFrame ? 1 : 0], -270, -270, 540, 540);
        ctx.restore();
        if (!stream.active) clearInterval(id);
      }, 80);
      Object.defineProperty(navigator, "mediaDevices", {
        value: { getUserMedia: async () => stream },
      });
      window.cameraStream = stream;
    },
    [frames[1], frames[2]].map(
      (f) => "data:image/png;base64," + f.buffer.toString("base64"),
    ),
  );
  await click(cam, "Scan");
  await click(cam, "Start camera");
  await cam.getByText("1 of 2 collected").waitFor();
  await cam.evaluate(() => (window.nextFrame = true));
  await cam.getByRole("heading", { name: "The Pythagorean theorem" }).waitFor();
  await cam.waitForFunction(() => !window.cameraStream.active);
  for (const width of [320, 360, 768, 800, 1024, 1366]) {
    await cam.setViewportSize({ width, height: 820 });
    assert.equal(
      await cam.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    assert.ok(
      await cam.evaluate(() => {
        const a = document.querySelector(".switch").getBoundingClientRect(),
          b = document
            .querySelector(".bar>.row:last-child")
            .getBoundingClientRect();
        return a.right <= b.left || a.top >= b.bottom;
      }),
      "header collision at " + width,
    );
  }
  console.log(
    "PASS simulated camera recovery from tilted frames 2 + 3, camera shutdown, viewport checks",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS standalone, desktop, mobile, offline reload, image recovery 3 + 1, quiz, authoring, undo/redo, persistence and retry",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
