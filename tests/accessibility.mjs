import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4190, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.CHROME || "chrome",
});
const issues = [];
try {
  for (const width of [390, 1366]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(4500);
    await page.goto("http://127.0.0.1:4190/");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const audit = async (state) => {
      const report = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      for (const violation of report.violations)
        issues.push([
          width,
          state,
          violation.id,
          violation.nodes.map((n) => n.target),
          violation.nodes[0].failureSummary,
        ]);
      console.log(width, state, report.violations.length);
    };
    await audit("lesson library");
    await click("Try a sample class");
    await click("Exit demo");
    await page.goto("http://127.0.0.1:4190/#paper");
    await page.reload();
    await page.locator(".stub img").first().waitFor();
    await audit("sheet");
    await click("Teach a class with one phone");
    await audit("class start");
    await page.locator(".lesson-link").first().click();
    await audit("lesson detail");
    await click("Take-home lesson");
    await audit("take-home lesson");
    await click("Read replies");
    await click("Try sample replies");
    await audit("take-home replies");
    await page.locator("summary").first().click();
    await audit("coaching");
    await click("Class check");
    await click("All lessons");
    await click("New lesson");
    await audit("editor first question");
    await page.getByLabel("Topic name").fill("Practice check");
    await audit("editor with draft");
    await click("Finish later");
    await audit("draft recovery");
    page.once("dialog", (d) => d.accept());
    await click("Discard draft Practice check");
    await click("Try a sample class");
    await click("Read sample photo");
    await page.getByRole("button", { name: "Review 6 answers" }).waitFor();
    await audit("class marks");
    await click("Inspect slips");
    await audit("individual slip");
    await click("All slips");
    await click("Review 6 answers");
    await audit("class teach");
    await click("Move the 25 tiles");
    await audit("tile diagram");
    await click("Move the tiles");
    await click("Count one edge");
    await audit("count the edge");
    await click("Class discussion");
    await click("Check again");
    await audit("class question");
    await click("Read sample photo");
    await click("Inspect slips");
    await page.locator(".slip-help").click();
    await audit("corrected help request");
    await click("Restore scanner reading");
    await click("All slips");
    await click("Review 6 answers");
    await audit("class result");
    await page.locator(".request-list summary").first().click();
    await page
      .getByRole("button", { name: "Mark as discussed · Group 1, slip 1" })
      .click();
    await audit("class conversation");
    await page.locator(".breakdown summary").click();
    await audit("answer breakdown");
    await click("Feedback cards");
    await audit("class cards");
    await click("Results");
    await click("Start a real session");
    await click("Whiteboard");
    await click("Paper");
    await click("Tear off code 1");
    await page.getByText("All 3 steps survived.").waitFor();
    await audit("torn sheet");
    await click("Reset sheet");
    await click("Open lesson");
    await audit("lesson");
    if (width <= 800) {
      await page.getByRole("button", { name: /Step 2 of 3, choose/ }).click();
      await audit("step selector");
      await click("Close");
    }
    await click("Ask about this step");
    await audit("mark");
    await click("Make question code");
    await page.getByAltText("Question QR code").waitFor();
    await audit("question code");
    const key = await page.locator(".stub-back strong").innerText();
    await click("Preview tutor view");
    await audit("preview");
    await click("Close");
    await click("Scan");
    await click("Enter question code");
    await page.getByLabel("Question code", { exact: true }).fill(key);
    await audit("enter question");
    await click("Open question");
    await audit("tutor");
    await click("Explain in a copy");
    await audit("note");
    await click("Close");
    await click("Explore square b, 16 square units");
    await audit("area");
    await click("Explore square b, 16 square units");
    await click("See the proof");
    await audit("proof");
    await click("Move the triangles");
    await page
      .getByRole("button", { name: "Move back", exact: true })
      .waitFor();
    await audit("rearranged");
    await click("Back to lesson");
    await click("Next step");
    await audit("quiz");
    await page.getByPlaceholder("Your answer").fill("25");
    await click("Check answer");
    await audit("hint");
    await click("Edit");
    await audit("editor");
    await click("Library");
    await audit("library");
    await click("Close");
    await click("Scan");
    await audit("scanner");
    await click("Try a damaged sheet");
    await audit("sample image");
    await click("Close");
    await page.getByRole("button", { name: /^Try offline sharing/ }).click();
    await page
      .getByRole("button", { name: "Recover lesson", exact: true })
      .waitFor();
    await audit("recovery");
    await page.goto("http://127.0.0.1:4190/lesson.html");
    await audit("student start");
    await page.locator('label[for="a1"]').click();
    await audit("student hint");
    await page.locator('label[for="show"]').click();
    await audit("student reasoning");
    await page.locator('label[for="b0"]').click();
    await page.locator('label[for="h"]').click();
    await audit("student help request");
    await context.close();
  }
  if (issues.length) console.log(JSON.stringify(issues.slice(0, 4)));
  assert.equal(issues.length, 0);
} finally {
  await browser.close();
  server.httpServer.close();
}
