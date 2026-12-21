import { chromium, webkit, firefox } from "playwright";
import { pathToFileURL } from "node:url";
import { mkdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
for (const engine of process.env.PUBLIC_APP
  ? [chromium]
  : [chromium, webkit, firefox]) {
  const b = await engine.launch(
    engine === chromium ? { channel: "chrome" } : {},
  );
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(6000);
    if (process.env.PUBLIC_APP) {
      await p.goto(process.env.PUBLIC_APP);
      await p
        .getByText("Ready offline", { exact: true })
        .waitFor({ state: "attached" });
      await p.context().setOffline(true);
      await p.reload();
    } else {
      await p.context().setOffline(true);
      await p.goto(pathToFileURL("dist/Chalkloop.html").href);
    }
    const btn = (name) =>
      p.getByRole("button", { name, exact: typeof name === "string" });
    const tap = (name) => btn(name).click();
    const shot = async (name) => {
      await p.waitForTimeout(230);
      assert.ok(
        await p
          .locator("dialog[open]")
          .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
        name + " overflow",
      );
      if (engine === chromium)
        await p.screenshot({ path: out + "/inspect-" + name + ".png" });
    };
    await tap("Try a sample class");
    await tap("Read sample photo");
    await btn("Inspect slips").waitFor();
    await shot("entry");
    await tap("Inspect slips");
    await shot("first");
    const answer = (k) => p.locator(".slip-answers button").nth(k);
    assert.equal(await answer(1).getAttribute("aria-pressed"), "true");
    await answer(0).click();
    await p.getByText(/Updated · A/).waitFor();
    await p.keyboard.press("Escape");
    assert.equal(await btn("Slip 1, A").getAttribute("aria-pressed"), "true");
    assert.ok(
      await btn("Inspect slips").evaluate(
        (el) => el === document.activeElement,
      ),
    );
    await tap("Inspect slips");
    await tap("Restore scanner reading");
    await tap("All slips");
    assert.equal(await btn("Slip 1, B").getAttribute("aria-pressed"), "true");
    await tap("Review 6 answers");
    await tap("Check again");
    await tap("Read sample photo");
    await tap("Inspect slips");
    await shot("second");
    await tap(/Help requested/);
    await p.getByText(/Updated · A · 13 · No H/).waitFor();
    await shot("changed");
    await tap("Restore scanner reading");
    await tap("All slips");
    await tap("Exit demo");
    await p.reload();
    await tap(/Right triangles/);
    await tap("Start class check");
    const upload = (buffer) =>
      p
        .locator("input[aria-label='Slip photo']")
        .setInputFiles({ name: "check.jpg", mimeType: "image/jpeg", buffer });
    const photo = readFileSync("docs/blurred-slip.jpg");
    await upload(photo);
    await tap("Review 6 answers");
    await tap("Check again");
    await upload(photo);
    await tap("Inspect slips");
    // Sample real pixels, not the SVG ring or the selected state. In the rotated
    // fixture the second letters are B C D A B C and even numbers request help.
    for (let i = 0; i < 6; i++) {
      const heading = await p.locator("#class-title").innerText();
      assert.equal(heading, `Slip ${i + 1} of 6`);
      const pixels = await p.locator(".scan-crop canvas").evaluate((el) => {
        const c = el.getContext("2d");
        const dark = (x, y) => c.getImageData(x, y, 1, 1).data[0] < 125;
        return [
          dark(32, 32),
          ...Array.from({ length: 6 }, (_, i) => dark(100 + i * 40, 228)),
          ...[100, 180, 260, 340].map((x) => dark(x, 178)),
          dark(345, 228),
        ];
      });
      assert.deepEqual(pixels, [
        true,
        ...Array.from({ length: 6 }, (_, k) => k === i),
        ...[0, 1, 2, 3].map((k) => k === (i + 1) % 4),
        i % 2 === 1,
      ]);
      if (i === 1) {
        for (const [width, height] of [
          [320, 568],
          [390, 844],
          [1366, 820],
        ]) {
          await p.setViewportSize({ width, height });
          await shot("blurred-" + width);
          assert.ok(
            await p
              .locator(".slip-help")
              .evaluate(
                (el) =>
                  el.getBoundingClientRect().bottom <=
                  document.querySelector(".slip-nav").getBoundingClientRect()
                    .top +
                    1,
              ),
            "help covered at " + width,
          );
        }
        await tap(/Help requested/);
        await answer(3).click();
      }
      await tap(i === 5 ? "Done" : "Next slip");
    }
    assert.equal(await btn("Slip 2, D").getAttribute("aria-pressed"), "true");
    assert.equal(
      await btn("Slip 2, help").getAttribute("aria-pressed"),
      "false",
    );
    await p.reload();
    await btn("Slip 2, D").waitFor();
    assert.equal(await btn("Slip 2, D").getAttribute("aria-pressed"), "true");
    assert.equal(await btn("Inspect slips").count(), 0);
    assert.ok(
      await p.evaluate(
        () =>
          !/blob:|data:image|frame|canvas/.test(JSON.stringify(sessionStorage)),
      ),
    );
    // Duplicate the sheet, then try a photo with just the second slip visible.
    const photos = await p.evaluate(async (base64) => {
      const img = new Image();
      img.src = "data:image/jpeg;base64," + base64;
      await img.decode();
      const canvas = document.createElement("canvas"),
        c = canvas.getContext("2d");
      canvas.width = img.width * 2;
      canvas.height = img.height;
      c.drawImage(img, 0, 0);
      c.drawImage(img, img.width, 0);
      const jpeg = () => canvas.toDataURL("image/jpeg", 0.97).split(",")[1];
      const both = jpeg();
      canvas.width = 215;
      canvas.height = 218;
      c.drawImage(img, -406, -236);
      return [both, jpeg()];
    }, photo.toString("base64"));
    for (const [i, data] of photos.entries()) {
      await upload(Buffer.from(data, "base64"));
      await tap("Inspect slips");
      await p
        .getByText(i ? /This number was missing/ : /More than one slip/)
        .waitFor();
      assert.equal(await p.locator(".scan-crop canvas").count(), 0);
      if (i) {
        await tap("Next slip");
        await p.locator(".scan-crop canvas").waitFor();
      }
      await tap("All slips");
    }
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "PASS actual upright photo pixels, rotation, corrections, undo, focus and reload without photos",
    );
  } finally {
    await b.close();
  }
}
