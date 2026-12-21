import { chromium, firefox, webkit } from "playwright";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { inflateRawSync } from "node:zlib";
import assert from "node:assert/strict";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
const title = "Whose or who's?";
const questions = [
  [
    "___ backpack is on the bus?",
    ["Whose", "Who's", "Who", "Whom"],
    "A",
    "Whose asks who owns the backpack.",
  ],
  [
    "___ coming to rehearsal?",
    ["Whom", "Whose", "Who's", "Who"],
    "C",
    "Who's means who is. Who is coming to rehearsal?",
  ],
];
const hints = [
  "What belongs to someone?",
  "Try replacing the word with “who is”. Does it fit?",
  "Do we need a person or an owner?",
  "Is the backpack a person?",
];
const parse = (code) =>
  JSON.parse(inflateRawSync(Buffer.from(code.split(".")[2], "base64")));
for (const engine of process.argv.length > 2
  ? process.argv.slice(2)
  : ["chrome", "webkit", "firefox"]) {
  const browser = await { chrome: chromium, webkit, firefox }[engine].launch(
    engine === "chrome" ? { channel: "chrome" } : {},
  );
  let p;
  try {
    const errors = [];
    const make = async (width, hash) => {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        reducedMotion: "reduce",
        hasTouch: true,
      });
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(6500);
      if (process.env.PUBLIC_APP) {
        await page.goto(process.env.PUBLIC_APP + hash);
        await page
          .getByText("Ready offline", { exact: true })
          .waitFor({ state: "attached" });
        await page.context().setOffline(true);
        await page.reload();
      } else {
        await page.context().setOffline(true);
        await page.goto(pathToFileURL("dist/Chalkloop.html").href + hash);
      }
      await page.evaluate(() => document.fonts.ready);
      return page;
    };
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const shot = async (name) => {
      assert.ok(
        await p.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll("dialog[open]"),
          ].every((e) => e.scrollWidth <= e.clientWidth + 1),
        ),
        name + " overflows",
      );
      if (engine === "chrome")
        await p.screenshot({ path: out + "/teacher-" + name + ".png" });
    };
    const pdf = async (name, n) => {
      if (engine !== "chrome") return;
      const path = out + "/" + name + ".pdf";
      await p.pdf({ path, format: "A4", printBackground: true });
      assert.equal(
        +execFileSync("pdfinfo", [path], { encoding: "utf8" }).match(
          /Pages:\s+(\d+)/,
        )[1],
        n,
      );
    };
    const save = async () =>
      decodeURIComponent(
        (
          await p.getByRole("link", { name: "Save file" }).getAttribute("href")
        ).split(",")[1],
      );
    p = await make(390, "#class");
    await click("New lesson");
    await p.getByLabel("Topic name").fill(title);
    for (const [i, [question, answers, key, reason]] of questions.entries()) {
      await p.getByLabel("Question " + (i + 1), { exact: true }).fill(question);
      for (const [k, o] of answers.entries())
        await p.getByLabel("Answer " + "ABCD"[k], { exact: true }).fill(o);
      await p.getByLabel("Explain the answer").fill(reason);
      if (!i) {
        await click("Continue");
        await p
          .getByRole("alert")
          .getByText(/Select a circle/)
          .or(p.getByText(/Select a circle/))
          .first()
          .waitFor();
      }
      await p.getByLabel(key + " is correct").check();
      if (!i) await shot("author");
      await click("Continue");
    }
    for (const [i, h] of hints.entries())
      await p.getByLabel("Prompt for " + "ABCD"[i]).fill(h);
    await shot("prompts");
    await click("Save check");
    await click("View lesson");
    await click("Share");
    const original = await save();
    assert.equal(parse(original).plan.checks[1].question, questions[1][0]);
    await p.getByText(/Includes both answer keys/).waitFor();
    if (engine === "chrome") writeFileSync(out + "/Grammar.loop", original);
    const n = await p.locator(".paper figure").count();
    assert.equal(n, 3);
    await pdf("Grammar-teacher", 1);
    const files = [];
    for (let i = 0; i < n; i++) {
      const url = await p.locator(".qr").getAttribute("src");
      files.push({
        name: i + ".png",
        mimeType: "image/png",
        buffer: Buffer.from(url.split(",")[1], "base64"),
      });
      await click("Next code");
    }
    await click("Close");
    await click("Open student copy");
    await click("Share");
    const student = parse(await save());
    assert.equal(student.plan, undefined);
    assert.ok(!JSON.stringify(student).includes("rehearsal"));
    await p.context().close();
    p = await make(320, "#lesson");
    await click("Scan");
    await p.locator("#files").setInputFiles(files.slice(1).reverse());
    await p.getByRole("heading", { name: title, exact: true }).waitFor();
    await click("Share");
    assert.equal(await save(), original);
    await click("Close");
    await click("Teach this check");
    await shot("start");
    await pdf("Grammar-slips", 1);
    await click("Start class check");
    await shot("question");
    assert.ok(
      await p
        .locator(".class-board > div span")
        .evaluateAll((nodes) => nodes.every((el) => el.clientHeight < 42)),
    );
    await click("Enter by hand");
    const mark = async (letters) => {
      for (const [i, c] of [...letters].entries())
        if (c !== "-") await click("Slip " + (i + 1) + ", " + c);
    };
    await mark("BBABAC");
    await click("Group");
    await mark("B");
    await click("Review 7 answers");
    await p.reload();
    await p.getByText(hints[1], { exact: true }).waitFor();
    await shot("explain");
    await click("Open mini-lesson");
    await click("Share");
    const mini = parse(await save());
    assert.equal(mini.plan, undefined);
    assert.ok(!JSON.stringify(mini).includes("rehearsal"));
    assert.ok(mini.steps[0].note.includes(hints[1]));
    await click("Close");
    await click("Return to class");
    await click("Check again");
    await click("Enter by hand");
    await mark("CACCBA");
    await p.getByLabel("Group", { exact: true }).selectOption("1");
    await mark("-B");
    await click("Review 7 answers");
    await p.getByText("2 → 3 correct").waitFor();
    await p.getByText(/6 slips with both answers. 2 unpaired/).waitFor();
    await click("Feedback cards");
    await p.reload();
    await p
      .locator("dialog")
      .getByText("Group 2 · Slip 2", { exact: true })
      .waitFor();
    assert.equal(await p.locator(".support-list article").count(), 8);
    await shot("feedback");
    await pdf("Grammar-feedback", 2);
    await click("Results");
    p.once("dialog", (d) => d.accept());
    await click("Finish and clear");
    assert.equal(
      await p.evaluate(() => sessionStorage.getItem("chalkloop.session.v1")),
      null,
    );
    await p.reload();
    await click("Library");
    await click("Teach a class");
    assert.match(await p.locator(".lesson-list").textContent(), /Whose/);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      engine,
      "offline creation, QR recovery without first code in second profile, student copy, mini-lesson, two groups, reload, cards and clearing",
    );
  } catch (e) {
    if (p && !p.isClosed())
      await p.screenshot({ path: out + "/failed-" + engine + ".png" });
    throw e;
  } finally {
    await browser.close();
  }
}
