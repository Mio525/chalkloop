import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
const names = ["Triangles", "Fractions", "Discounts", "Grammar"];
for (const engine of process.argv.length > 2
  ? process.argv.slice(2)
  : ["chrome", "webkit", "firefox"]) {
  const b = await { chrome: chromium, webkit, firefox }[engine].launch(
    engine === "chrome" ? { channel: "chrome" } : {},
  );
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  let q;
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const shot = async (page, name) => {
    if (engine === "chrome")
      await page.screenshot({
        path: out + "/home-" + name + ".png",
        fullPage: true,
      });
  };
  const pdf = async (page, name) => {
    if (engine !== "chrome") return;
    const path = out + "/" + name + ".pdf";
    await page.pdf({ path, format: "A4", printBackground: false });
    assert.match(
      execFileSync("pdfinfo", [path], { encoding: "utf8" }),
      /Pages:\s+1\b/,
    );
  };
  try {
    p.setDefaultTimeout(7000);
    if (process.env.PUBLIC_APP) {
      await p.goto(process.env.PUBLIC_APP + "#home");
      await p
        .getByText("Ready offline", { exact: true })
        .waitFor({ state: "attached" });
      await p.context().setOffline(true);
      await p.reload();
    } else {
      await p.context().setOffline(true);
      await p.goto(pathToFileURL("dist/Chalkloop.html").href + "#home");
    }
    for (let k = 0; k < 4; k++) {
      const name = names[k];
      if (k === 3) {
        await click("Whiteboard");
        await click("Scan");
        await p.locator("#files").setInputFiles("docs/grammar.loop");
        await click("Teach this check");
        await click("Take-home lesson");
      } else if (k) {
        await click("All lessons");
        await p.locator(".lesson-link").nth(k).click();
        await click("Take-home lesson");
      }
      const link = p.getByRole("link", { name: "Save offline lesson" });
      await link.waitFor();
      const html = decodeURIComponent(
        (await link.getAttribute("href")).split(",").slice(1).join(","),
      );
      const file = out + "/Take-home-" + name + ".html";
      if (engine === "chrome") {
        const download = p.waitForEvent("download");
        await link.click();
        await (await download).saveAs(file);
        assert.equal(readFileSync(file, "utf8"), html);
      } else writeFileSync(file, html);
      const id = (await link.getAttribute("download")).slice(-9, -5);
      if (!k && !process.env.REGENERATE)
        assert.equal(readFileSync("public/lesson.html", "utf8"), html);
      assert.match(id, /^[0-9]{4}$/);
      assert.doesNotMatch(html, /<script|<form|https?:\/\//i);
      if (k === 0) {
        await shot(p, "teacher");
        const frame = p.frameLocator("iframe");
        await frame.locator('label[for="a1"]').click();
        await frame.locator(".hint.a1").waitFor();
        await pdf(p, "Take-home-app");
        await click("Read replies");
        await click("Lesson");
        await frame.locator(".hint.a1").waitFor();
      }
      q = await b.newPage({
        viewport: { width: k === 3 ? 320 : 390, height: 844 },
        javaScriptEnabled: false,
        hasTouch: true,
      });
      q.setDefaultTimeout(5500);
      await q.context().setOffline(true);
      const req = [];
      q.on("request", (r) => req.push(r.url()));
      q.on("pageerror", (e) => errors.push(e.message));
      await q.goto(pathToFileURL(file).href);
      const choose = async (key) =>
        q.locator('label[for="' + key + '"]').click();
      if (!k) await shot(q, "student");
      assert.ok(!(await q.locator(".more").isVisible()));
      await choose("a1");
      assert.equal(await q.locator(".hint:visible").count(), 1);
      if (!k) await shot(q, "hint");
      await choose("show");
      await choose("b" + [0, 1, 2, 2][k]);
      await choose("h");
      const code = await q.locator("output").innerText();
      assert.equal(code, id + " B" + "ABCC"[k] + "H");
      assert.equal(
        await q
          .locator(".check .answer span:visible")
          .innerText()
          .then((s) => s.trim()),
        "That works.",
      );
      if (!k) await shot(q, "return");
      assert.ok(
        await q.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await pdf(q, "Take-home-" + name);
      const paths = await q.evaluate(() => {
        const outputs = [];
        for (let i = 0; i < 4; i++) {
          document.getElementById("a" + i).click();
          for (let j = 0; j < 4; j++) {
            document.getElementById("b" + j).click();
            for (const feeling of ["h", "e"]) {
              document.getElementById(feeling).click();
              outputs.push(document.querySelector("output").innerText);
            }
          }
        }
        return outputs;
      });
      assert.deepEqual(
        paths,
        [..."ABCD"].flatMap((a) =>
          [..."ABCD"].flatMap((b) =>
            ["H", "E"].map((h) => id + " " + a + b + h),
          ),
        ),
      );
      assert.deepEqual(
        req.filter((u) => !u.startsWith("file:")),
        [],
      );
      await q.close();
      await click("Read replies");
      const area = p.locator("dialog textarea");
      await area.fill(code);
      await p.getByText("1 of 1 asked for help").waitFor();
      await p.getByText("1 of those still asked for help.").waitFor();
      await area.fill(
        code +
          "\n" +
          code +
          "\ninvalid\n" +
          (id === "0000" ? "0001" : "0000") +
          " ABH",
      );
      await p.getByText("2 of 2 asked for help").waitFor();
      await p.getByText(/Some replies match/).waitFor();
      await p.getByText(/Different sheet number/).waitFor();
      await click("Try sample replies");
      await p.getByText("1 of 3 asked for help").waitFor();
      if (!k) await shot(p, "sample");
      await p.locator("summary").first().click();
      await p.getByText("Try later without choices").first().waitFor();
      await click("Back to my replies");
      assert.match(await area.inputValue(), /invalid/);
      await click("Clear replies");
      await click("Class check");
      const linkBox = await p.locator(".home-link").boundingBox();
      assert.ok(linkBox.height >= 44 && linkBox.height < 68);
      assert.ok(
        await p
          .locator("dialog")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      if (!k) await shot(p, "class");
      console.log(
        "PASS",
        engine,
        name,
        id,
        Buffer.byteLength(html),
        "bytes, fresh offline student, scripts disabled, all 32 replies and teacher review",
      );
    }
    assert.deepEqual(errors, []);
  } catch (e) {
    await shot(p, "fail");
    if (q && !q.isClosed()) await shot(q, "fail-child");
    throw e;
  } finally {
    await b.close();
  }
}
