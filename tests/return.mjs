import { chromium, firefox, webkit } from "playwright";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
const engines = { chrome: chromium, firefox, webkit };
for (const name of process.argv.length > 2
  ? process.argv.slice(2)
  : Object.keys(engines)) {
  const browser = await engines[name].launch(
    name === "chrome" ? { channel: process.env.CHROME || "chrome" } : {},
  );
  try {
    const errors = [];
    const device = async (width) => {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        hasTouch: true,
        reducedMotion: "reduce",
      });
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(6500);
      if (process.env.PUBLIC_APP) {
        await page.goto(process.env.PUBLIC_APP + "#paper");
        await page.getByText("Ready offline").waitFor();
        await page.context().setOffline(true);
        await page.reload();
      } else {
        await page.context().setOffline(true);
        await page.goto(pathToFileURL("dist/Chalkloop.html").href + "#paper");
      }
      await page.getByText("Ready offline").waitFor();
      await page.evaluate(() => document.fonts.ready);
      return page;
    };
    const click = (p, label) =>
      p.getByRole("button", { name: label, exact: true }).click();
    const shot = async (p, n) => {
      if (name === "chrome")
        await p.screenshot({ path: out + "/" + n + ".png" });
    };
    const student = await device(390),
      teacher = await device(1230);
    await click(student, "Open lesson");
    await click(student, "Next step");
    await student.getByLabel("Your answer").fill("25");
    await click(student, "Check answer");
    await click(student, "Ask about this step");
    const board = student.getByRole("button", {
      name: "Mark a spot on the board",
    });
    const box = await board.boundingBox();
    await board.tap({
      position: { x: box.width * 0.915, y: box.height * 0.56 },
    });
    const spot = (p) =>
      p
        .locator(".target")
        .first()
        .evaluate((el) => [
          parseFloat(el.style.left),
          parseFloat(el.style.top),
        ]);
    const position = await spot(student);
    assert.ok(
      Math.abs(position[0] - 91.5) < 1 && Math.abs(position[1] - 56) < 1,
    );
    await board.press("ArrowLeft");
    assert.ok((await spot(student))[0] < position[0]);
    await board.press("ArrowRight");
    await student
      .getByRole("dialog")
      .getByText(/Before the solution/)
      .waitFor();
    await shot(student, "ask-step");
    await click(student, "Make question code");
    const qr = await student
      .getByAltText("Question QR code")
      .getAttribute("src");
    const code = await student.locator(".stub-back strong").innerText();
    assert.equal(code.replaceAll(" ", "").length, 12);
    await shot(student, "question-code");
    const phoneScreen = await student.screenshot();
    await click(student, "Preview tutor view");
    assert.deepEqual(await spot(student), position);
    await click(student, "Close");
    await click(teacher, "Scan");
    const buffer = Buffer.from(qr.split(",")[1], "base64");
    if (name === "chrome") writeFileSync(out + "/question.png", buffer);
    await teacher
      .locator("#files")
      .setInputFiles({ name: "question.png", mimeType: "image/png", buffer });
    await teacher.getByText("A student has a question").waitFor();
    assert.deepEqual(await spot(teacher), position);
    await shot(teacher, "tutor");
    await click(teacher, "Close");
    await click(teacher, "Scan");
    await teacher.locator("#files").setInputFiles({
      name: "phone.png",
      mimeType: "image/png",
      buffer: phoneScreen,
    });
    await teacher.getByText("A student has a question").waitFor();
    assert.deepEqual(await spot(teacher), position);
    await click(teacher, "Close");
    await click(teacher, "Scan");
    await click(teacher, "Enter question code");
    await teacher.getByLabel("Question code", { exact: true }).fill("1234");
    await click(teacher, "Open question");
    await teacher.getByText("Check all 12 characters and try again.").waitFor();
    await teacher
      .getByLabel("Question code", { exact: true })
      .fill(code.toLowerCase());
    await click(teacher, "Open question");
    assert.deepEqual(await spot(teacher), position);
    await click(teacher, "Explain in a copy");
    const note =
      "The number inside a square counts tiles. How many fit along one edge?";
    await teacher.getByLabel("Your explanation").fill(note);
    await click(teacher, "Create reply copy");
    await teacher.getByText(note).waitFor();
    await shot(teacher, "reply-desktop");
    await teacher.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem("chalkloop.v1"))?.lessons.length === 2,
    );
    const stored = await teacher.evaluate(() =>
      JSON.parse(localStorage.getItem("chalkloop.v1")),
    );
    assert.equal(stored.lessons.length, 2);
    assert.ok(!stored.lessons[0].reply);
    await click(teacher, "Paper");
    const images = teacher.locator(".stub img");
    await images.nth(2).waitFor();
    const files = [];
    for (const i of [2, 0]) {
      const data = await images.nth(i).getAttribute("src");
      files.push({
        name: i + ".png",
        mimeType: "image/png",
        buffer: Buffer.from(data.split(",")[1], "base64"),
      });
    }
    await click(student, "Scan");
    await student.locator("#files").setInputFiles(files);
    await student.getByText(note).waitFor();
    assert.ok(Math.abs((await spot(student))[0] - position[0]) < 0.01);
    await student.getByLabel("Your answer").waitFor();
    await shot(student, "reply-phone");
    await student.waitForFunction(() =>
      JSON.parse(localStorage.getItem("chalkloop.v1"))?.lessons.some(
        (l) => l.reply,
      ),
    );
    await student.reload();
    await student.getByText(note).waitFor();
    await student.getByLabel("Your answer").fill("5");
    await click(student, "Check answer");
    await student.getByText(/Correct!/).waitFor();
    await click(student, "Ask about this step");
    await click(student, "Make question code");
    await click(student, "Preview tutor view");
    await click(student, "Reply on this device");
    await student
      .getByLabel("Your explanation")
      .fill("This spot is on the final solution.");
    await click(student, "Create reply copy");
    await student.getByText(/Your tutor marked the solution/).waitFor();
    assert.equal(await student.locator(".target").count(), 0);
    await student.getByLabel("Your answer").fill("5");
    await click(student, "Check answer");
    await student.getByText(/This spot is on the final solution/).waitFor();
    await student.locator(".target").waitFor();
    await click(teacher, "Open lesson");
    await click(teacher, "Explore a fresh triangle");
    await teacher.getByLabel("Side a").press("ArrowRight");
    await teacher.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem("chalkloop.v1")).lessons[2]
          ?.triangle[0] === 4,
    );
    await teacher.reload();
    const changed = await teacher.evaluate(() =>
      JSON.parse(localStorage.getItem("chalkloop.v1")),
    );
    assert.deepEqual(changed.lessons.slice(0, 2), stored.lessons);
    assert.deepEqual(changed.lessons[2].triangle, [4, 4]);
    assert.deepEqual(errors, []);
    console.log(
      name,
      "PASS isolated offline student, QR and typed return, original preserved, reply missing tab, reload, retry",
      code,
    );
  } finally {
    await browser.close();
  }
}
