import { chromium, webkit, firefox } from "playwright";
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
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
      viewport: { width: 320, height: 650 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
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
    const button = (name) =>
      p.getByRole("button", { name, exact: typeof name === "string" });
    const click = (name) => button(name).click();
    const field = (name) => p.getByLabel(name, { exact: true });
    const count = () =>
      p.evaluate(
        () =>
          Object.keys(sessionStorage).filter((x) =>
            x.startsWith("chalkloop.check-draft."),
          ).length,
      );
    async function shot(name) {
      assert.ok(
        await p
          .locator("dialog[open]")
          .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      );
      if (engine === chromium)
        await p.screenshot({ path: out + "/draft-" + name + ".png" });
    }
    await click("New lesson");
    await click("Cancel");
    assert.equal(await count(), 0);
    // A prompt-only revision keeps the original tile drawing. A new first
    // question must never inherit a stale diagram, even after reloading.
    await click(/Right triangles/);
    await click("Adapt");
    await field("Topic name").fill("Revised tile prompt");
    const explanation =
      "Imagine squares built on each side of the triangle. The two smaller squares have 9 and 16 tiles, which add up to 25 tiles on the longest side. A 5-by-5 square fits those 25 tiles, so the hypotenuse is 5.";
    await p
      .getByRole("textbox", { name: "Explain the answer" })
      .fill(explanation);
    await click("Continue");
    await click("Continue");
    await field("Prompt for B").fill("Where does one row end?");
    await click("Finish later");
    await p.reload();
    await click(/Revised tile prompt.*Resume draft/);
    await click("Save check");
    await click("Take-home lesson");
    const student = p.frameLocator('iframe[title="Student lesson"]');
    await student.locator(".scene").waitFor();
    await student.locator('label[for="a1"]').click();
    await student.getByText("Where does one row end?").waitFor();
    assert.equal(await student.locator(".worked").isVisible(), false);
    await student.locator('label[for="show"]').click();
    await student.getByText(explanation, { exact: true }).waitFor();
    await student.getByText("5 per edge").waitFor();
    await click("Class check");
    await click("Adapt");
    await field("Topic name").fill("Different problem");
    await field("Question 1").fill("Which is the smallest odd prime above 3?");
    await click("Continue");
    await click("Continue");
    assert.equal(await p.getByLabel("Mini-lesson board").inputValue(), "-1");
    await click("Save check");
    await click("Take-home lesson");
    await student.locator('label[for="a1"]').waitFor();
    assert.equal(await student.locator(".scene").count(), 0);
    assert.equal(await student.getByText("5 per edge").count(), 0);
    await click("Class check");
    await click("All lessons");
    await click("New lesson");
    const name = "A lesson " + "x".repeat(41);
    await field("Topic name").fill(name);
    await field("Question 1").fill("Which number comes after 6?");
    for (const [i, k] of Array.from("ABCD").entries())
      await field("Answer " + k).fill(String(5 + i));
    await field("C is correct").check();
    await p
      .getByRole("textbox", { name: "Explain the answer" })
      .fill("Count one step forward.");
    await p.getByText("Draft saved in this tab").waitFor();
    await shot("first");
    await click("Continue");
    await field("Question 2").fill("Which number comes after 9?");
    await p.reload();
    await button(/Resume draft · Step 2/).waitFor();
    await shot("resume");
    await click(/Resume draft · Step 2/);
    assert.equal(
      await field("Question 2").inputValue(),
      "Which number comes after 9?",
    );
    await click("Back");
    assert.ok(await field("C is correct").isChecked());
    assert.equal(await field("Topic name").inputValue(), name);
    await field("Topic name").fill("Counting");
    await click("Continue");
    for (const [i, k] of Array.from("ABCD").entries())
      await field("Answer " + k).fill(String(9 + i));
    await field("B is correct").check();
    await p
      .getByRole("textbox", { name: "Explain the answer" })
      .fill("Ten follows nine.");
    await click("Continue");
    await field("Prompt for C").fill("What comes before it?");
    await click("Finish later");
    await click(/Right triangles/);
    await click("Adapt");
    await field("Topic name").fill("Trial adaptation");
    await click("Finish later");
    await p.reload();
    await button(/Trial adaptation.*Resume draft/).waitFor();
    assert.equal(await count(), 2);
    await shot("both");
    await click(/Counting.*Resume draft/);
    assert.equal(
      await field("Prompt for C").inputValue(),
      "What comes before it?",
    );
    // A full library must not delete the independent recovery copy.
    await p.evaluate(() => {
      const put = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (this === localStorage)
          throw new DOMException("Full", "QuotaExceededError");
        return put.call(this, k, v);
      };
    });
    await click("Save check");
    await p.getByText(/library could not save/).waitFor();
    assert.equal(await count(), 2);
    await p.reload();
    await click(/Counting.*Resume draft/);
    assert.equal(
      await field("Prompt for C").inputValue(),
      "What comes before it?",
    );
    await click("Save check");
    await button("Start class check").waitFor();
    await p.waitForFunction(
      () =>
        Object.keys(sessionStorage).filter((x) =>
          x.startsWith("chalkloop.check-draft."),
        ).length === 1,
    );
    assert.equal(await count(), 1);
    await click("All lessons");
    await p.reload();
    await button(/Counting.*Which number/).waitFor();
    await click(/Trial adaptation.*Resume draft/);
    await click("Continue");
    await click("Continue");
    const selectedBoard = p.locator(".plan-form option:checked");
    assert.match(await selectedBoard.innerText(), /Right triangles/);
    await p
      .getByLabel("Mini-lesson board")
      .selectOption({ label: "First drawing · Counting" });
    await p.reload();
    await click(/Trial adaptation.*Resume draft/);
    assert.match(
      await p.locator(".plan-form option:checked").innerText(),
      /Saved drawing · Counting/,
    );
    await click("Finish later");
    assert.equal(await p.locator(".draft-row").count(), 1);
    p.once("dialog", (d) => d.dismiss());
    await click("Discard draft Trial adaptation");
    assert.equal(await count(), 1);
    p.once("dialog", (d) => d.accept());
    await click("Discard draft Trial adaptation");
    assert.equal(await count(), 0);
    await p.reload();
    await click("New lesson");
    await p.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new Error("storage unavailable");
      };
    });
    await field("Topic name").fill("This must remain");
    await p.getByText(/Can't save draft/).waitFor();
    p.once("dialog", (d) => d.dismiss());
    await click("Cancel");
    assert.equal(await field("Topic name").inputValue(), "This must remain");
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "PASS offline draft on all steps, adaptation, multiple drafts, save, discard and unavailable storage",
    );
  } finally {
    await b.close();
  }
}
