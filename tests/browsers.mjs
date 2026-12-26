// Test production under a subpath. Turn the server off before reloading,
// which avoids depending on the engine's emulation of offline mode.
import { firefox, webkit, chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
const engines = { firefox, webkit, chrome: chromium };
const requested = process.argv.slice(2);
let failed = false;
for (const name of requested.length ? requested : Object.keys(engines)) {
  const browser = await engines[name].launch(
    name === "chrome" ? { channel: "chrome" } : {},
  );
  console.log(name, browser.version());
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    if (!/^\/chalkloop\/(assets\/)?[\w.-]*$/.test(path)) {
      res.writeHead(404);
      return res.end();
    }
    const file = path.slice(11) || "index.html";
    try {
      const content = readFileSync("dist/" + file);
      res.setHeader(
        "Content-Type",
        {
          html: "text/html",
          js: "application/javascript",
          css: "text/css",
          pdf: "application/pdf",
          png: "image/png",
          svg: "image/svg+xml",
        }[file.split(".").pop()] || "application/octet-stream",
      );
      res.end(content);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const root = "http://127.0.0.1:" + server.address().port + "/chalkloop/";
  for (const mode of ["hosted", "standalone"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const p = await context.newPage();
    p.setDefaultTimeout(8500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const btn = (label) => p.getByRole("button", { name: label, exact: true });
    const click = async (label) => btn(label).click();
    try {
      const live = mode === "hosted";
      await p.goto(
        (live ? root : pathToFileURL("dist/Chalkloop.html").href) + "#paper",
      );
      await p.getByText("Ready offline", { exact: true }).waitFor();
      if (live) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
        await p.reload();
        await p.getByText("Ready offline", { exact: true }).waitFor();
      }
      await p.evaluate(() => document.fonts.ready);
      await click("Tear off code 1");
      await p.getByText("All 3 steps survived.").waitFor();
      await click("Play recovered lesson");
      await p.getByText("Recovered from 2 of 3 codes").waitFor();
      console.log(name, mode, "tear-off recovery from remaining images PASS");
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        390,
      );
      await p.screenshot({
        path: out + "/" + name + "-" + mode + ".png",
        fullPage: true,
      });
      const sibling = await p.context().newPage();
      await sibling.goto(p.url());
      await sibling.getByText("Ready offline").waitFor({ timeout: 6500 });
      for (const [tab, title] of [
        [p, "First tab"],
        [sibling, "Second tab"],
      ]) {
        tab.setDefaultTimeout(6000);
        await tab.getByRole("button", { name: "Edit", exact: true }).click();
        await tab.getByRole("button", { name: "Rename lesson" }).click();
        await tab.getByLabel("Lesson title").fill(title);
        await tab.getByRole("button", { name: "Save", exact: true }).click();
        await tab.getByRole("heading", { name: title }).waitFor();
        await tab.waitForFunction(
          (t) => localStorage.getItem("chalkloop.v1")?.includes(t),
          title,
        );
      }
      await sibling.close();
      await p.reload();
      await click("Library");
      await p.getByRole("button", { name: "First tab", exact: true }).waitFor();
      await p
        .getByRole("button", { name: /Second tab/ })
        .first()
        .waitFor();
      await click("New Pythagoras example");
      await click("Share");
      // Use the codes from this browser's own export. A clean checkout should
      // exercise the full round trip without artifacts from a different test.
      const codes = [];
      for (let i = 0; i < 3; i++) {
        const src = await p.locator(".qr").getAttribute("src");
        assert.match(src, /^data:image\/png;base64,/);
        codes.push({
          name: "tab-" + i + ".png",
          mimeType: "image/png",
          buffer: Buffer.from(src.split(",")[1], "base64"),
        });
        await click("Next code");
      }
      assert.equal(
        new Set(codes.map((x) => x.buffer.toString("base64"))).size,
        3,
      );
      await click("Test a missing code");
      await click("Recover lesson");
      await p.getByText("Exact match").waitFor();
      await click("Replay copy");
      await click("Next step");
      await click("See the proof");
      await p.getByRole("slider", { name: "Move the triangles" }).press("End");
      await p.getByText("9 + 16 = 25", { exact: true }).waitFor();
      await click("Back to lesson");
      await click("Next step");
      await p.getByPlaceholder("Your answer").fill("25");
      await click("Check answer");
      await p.getByText(/25 is the area/).waitFor();
      await click("Try again");
      await p.getByPlaceholder("Your answer").fill("5");
      await click("Check answer");
      await p.getByText(/Correct!/).waitFor();
      await click("Scan");
      await p.locator("#files").setInputFiles([codes[2], codes[0]]);
      await p
        .getByRole("heading", { name: "The Pythagorean theorem" })
        .waitFor();
      await click("Library");
      await click("New lesson");
      await p.getByLabel("Lesson title").fill("Browser check");
      await click("Create lesson");
      const b = await p.locator(".canvas").boundingBox();
      await p.mouse.move(b.x + 25, b.y + 25);
      await p.mouse.down();
      await p.mouse.move(b.x + 108, b.y + 108, { steps: 6 });
      await p.mouse.up();
      await p.locator(".canvas polyline").waitFor();
      await p.reload();
      await p.getByRole("heading", { name: "Browser check" }).waitFor();
      await p.locator(".canvas polyline").waitFor();
      await click("Scan");
      await click("Try a damaged sheet");
      await click("Read the two visible codes");
      await p
        .getByRole("heading", { name: "The courtyard shortcut" })
        .waitFor();
      await click("Share");
      const href = await p
        .getByRole("link", { name: "Save file" })
        .getAttribute("href");
      assert.equal(
        decodeURIComponent(href.split(",")[1]),
        readFileSync("docs/courtyard.loop", "utf8"),
      );
      assert.deepEqual(errors, []);
      console.log(
        name,
        mode,
        "PASS offline, recovery, quiz, QR images, drawing, persistence and courtyard import",
      );
    } catch (e) {
      failed = true;
      console.log(
        name,
        mode,
        "FAILED",
        e.message.slice(0, 380),
        errors.slice(0, 3),
        await p
          .locator("body")
          .innerText({ timeout: 500 })
          .then((s) => s.slice(-260))
          .catch(() => ""),
      );
      await p
        .screenshot({ path: out + "/" + name + "-" + mode + "-failed.png" })
        .catch(() => {});
    } finally {
      await p.context().close();
    }
  }
  if (server.listening) server.close();
  await browser.close();
}
if (failed) process.exitCode = 1;
