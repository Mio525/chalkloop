import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
try {
  const device = async (width) => {
    const p = await b.newPage({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
      hasTouch: true,
    });
    p.setDefaultTimeout(7500);
    if (process.env.PUBLIC_APP) {
      await p.goto(process.env.PUBLIC_APP + "#paper");
      await p.getByText("Ready offline").waitFor();
      await p.context().setOffline(true);
      await p.reload();
    } else {
      await p.context().setOffline(true);
      await p.goto(pathToFileURL("dist/Chalkloop.html").href + "#paper");
    }
    await p.getByText("Ready offline").waitFor();
    await p.evaluate(() => document.fonts.ready);
    return p;
  };
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  const incoming = async (p, file) => {
    await click(p, "Scan");
    await p.locator("#files").setInputFiles(file);
    await p.getByRole("dialog").waitFor({ state: "hidden" });
  };
  const author = await device(1366);
  await incoming(author, "docs/courtyard.loop");
  await click(author, "Paper");
  await author.locator(".stub img").nth(2).waitFor();
  await author.screenshot({ path: out + "/courtyard-paper.png" });
  await author.pdf({
    path: out + "/courtyard.pdf",
    format: "A4",
    printBackground: true,
  });
  const wait = author.waitForEvent("download");
  await click(author, "Save image");
  await (await wait).saveAs(out + "/full.png");
  const url =
    "data:image/png;base64," +
    readFileSync(out + "/full.png").toString("base64");
  const cover = await author.evaluate(async (src) => {
    const i = new Image();
    i.src = src;
    await i.decode();
    const canvas = document.createElement("canvas");
    canvas.width = i.width;
    canvas.height = i.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(i, 0, 0);
    ctx.fillStyle = "#dfd9cb";
    ctx.fillRect(40, 315, 520, 600);
    ctx.translate(300, 615);
    ctx.rotate(-0.19);
    ctx.textAlign = "center";
    ctx.font = "bold 48px sans-serif";
    ctx.fillStyle = "#484334";
    ctx.fillText("MISSING", 0, 18);
    return canvas.toDataURL("image/png").split(",")[1];
  }, url);
  writeFileSync(out + "/covered.png", Buffer.from(cover, "base64"));
  if (process.env.GENERATE)
    writeFileSync("public/courtyard.png", Buffer.from(cover, "base64"));
  const expected = readFileSync("docs/courtyard.loop", "utf8");
  const verify = async (p) => {
    await p.getByText("Recovered from 2 of 3 codes").waitFor();
    await click(p, p.viewportSize().width < 800 ? "Share" : "Share lesson");
    const href = await p
      .getByRole("link", { name: "Save file" })
      .getAttribute("href");
    assert.equal(decodeURIComponent(href.split(",")[1]), expected);
    await click(p, "Close");
  };
  const tester = await device(390);
  await click(tester, "Scan");
  await click(tester, "Try a damaged sheet");
  await tester
    .getByRole("button", { name: "Read the two visible codes" })
    .scrollIntoViewIfNeeded();
  await tester.screenshot({ path: out + "/try-sheet.png" });
  await click(tester, "Read the two visible codes");
  await verify(tester);
  console.log("PASS Scan example in fresh offline profile");
  const camera = await device(390);
  await camera.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 1280;
    c.height = 720;
    const stream = c.captureStream(12);
    const id = setInterval(() => {
      c.getContext("2d").drawImage(img, 0, 0, 1280, 720);
      if (!stream.active) clearInterval(id);
    }, 90);
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: async () => stream },
    });
    window.stream = stream;
  }, "data:image/png;base64," + cover);
  await click(camera, "Scan");
  await click(camera, "Start camera");
  await verify(camera);
  assert.equal(await camera.evaluate(() => window.stream.active), false);
  console.log("PASS static two-code video and camera shutdown");
  const student = await device(390);
  await incoming(student, out + "/full.png");
  await verify(student);
  await incoming(student, out + "/covered.png");
  await verify(student);
  await student.waitForTimeout(250);
  await student.reload();
  await student.getByRole("button", { name: "Next step" }).waitFor();
  assert.equal(
    await student.evaluate(
      () => JSON.parse(localStorage.getItem("chalkloop.v1")).lessons.length,
    ),
    2,
  );
  await click(student, "Next step");
  await student.screenshot({ path: out + "/courtyard-mobile.png" });
  await click(student, "Next step");
  await student.getByLabel("Your answer").fill("4");
  await click(student, "Check answer");
  await student.getByText(/Correct!/).waitFor();
  await click(student, "Edit");
  await student.locator(".canvas").tap({ position: { x: 50, y: 80 } });
  await student.waitForFunction(
    () => JSON.parse(localStorage.getItem("chalkloop.v1")).lessons.length === 3,
  );
  const edited = await student.evaluate(() =>
    JSON.parse(localStorage.getItem("chalkloop.v1")),
  );
  assert.ok(edited.ids[2].startsWith("draft:"));
  assert.equal(edited.lessons[1].steps[2].marks.length, 0);
  assert.equal(edited.lessons[2].steps[2].marks.length, 1);
  console.log(
    "PASS image export, covered code, identical file, deduplication, Watch on reload and courtyard quiz",
  );
} finally {
  await b.close();
}
