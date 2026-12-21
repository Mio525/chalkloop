import { chromium, firefox, webkit } from "playwright";
import { pathToFileURL } from "node:url";
import { readFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const out = process.env.EVIDENCE || "test-results";
mkdirSync(out, { recursive: true });
for (const engine of process.argv.length > 2
  ? process.argv.slice(2)
  : ["chrome", "webkit", "firefox"]) {
  const b = await { chrome: chromium, firefox, webkit }[engine].launch(
    engine === "chrome" ? { channel: "chrome" } : {},
  );
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(7000);
    if (process.env.PUBLIC_APP) {
      await p.goto(process.env.PUBLIC_APP + "#class");
      await p
        .getByText("Ready offline", { exact: true })
        .waitFor({ state: "attached" });
      await p.context().setOffline(true);
      await p.reload();
    } else {
      await p.context().setOffline(true);
      await p.goto(pathToFileURL("dist/Chalkloop.html").href + "#class");
    }
    await p.evaluate(() => document.fonts.ready);
    const btn = (name) =>
      p.getByRole("button", { name, exact: typeof name === "string" });
    const click = (name) => btn(name).click();
    const shot = async (name) => {
      if (engine === "chrome")
        await p.screenshot({ path: out + "/class-" + name + ".png" });
    };
    const dialog = p.locator("dialog");
    const result = () =>
      dialog.getByRole("heading", { name: "2 → 4 correct" }).waitFor();
    const selected = () =>
      p
        .locator(".class-entry")
        .evaluateAll((rows) =>
          rows.map((row) =>
            [...row.querySelectorAll("button:not(.help-mark)")].findIndex(
              (b) =>
                b.ariaPressed === "true" ||
                b.getAttribute("aria-pressed") === "true",
            ),
          ),
        );
    const helpRead = () =>
      p
        .locator(".help-mark")
        .evaluateAll((btns) => btns.map((b) => b.getAttribute("aria-pressed")));
    const upload = async (buffer) =>
      p
        .locator('input[aria-label="Slip photo"]')
        .setInputFiles({ name: "group.jpg", mimeType: "image/jpeg", buffer });
    for (let k = 0; k < 3; k++) {
      if (k) await click("All lessons");
      else await shot("library");
      await dialog.locator(".lesson-link").nth(k).click();
      if (engine === "chrome") {
        const path = out + "/slips-" + k + ".pdf";
        await p.emulateMedia({ media: "print" });
        await p.pdf({ path, format: "A4", printBackground: true });
        await p.emulateMedia({ media: null });
        assert.match(
          execFileSync("pdfinfo", [path], { encoding: "utf8" }),
          /Pages:\s+1\b/,
        );
      }
      if (!k) await shot("start");
      await click("Try six sample slips");
      await btn("Review 6 answers").waitFor();
      if (!k) {
        await shot("marks");
        assert.deepEqual(await selected(), [1, 2, 1, 0, 1, 2]);
        await click("Enlarge slip photo");
        await click("Shrink slip photo");
        await click("Slip 1, A");
        assert.equal((await selected())[0], 0);
        await click("Slip 1, B");
      }
      await click("Review 6 answers");
      await dialog.getByText("2 of 6 correct").waitFor();
      if (!k) {
        await shot("teach");
        await click("Open mini-lesson");
        await p.getByRole("heading", { name: "Area or length?" }).waitFor();
        await click("Return to class");
      }
      await click("Check again");
      await click("Read sample photo");
      await btn("Review 6 answers").waitFor();
      assert.deepEqual(await helpRead(), [
        "true",
        "false",
        "false",
        "true",
        "false",
        "false",
      ]);
      if (!k) await shot("help");
      await click("Review 6 answers");
      await result();
      if (!k) {
        await shot("result");
        await dialog.locator(".breakdown summary").click();
        await dialog.getByText("Changed to incorrect").waitFor();
        await dialog.locator(".breakdown summary").click();
        await dialog.getByText("2 students asked for help").waitFor();
        await dialog.getByText(/1 got the second/).waitFor();
        await dialog.locator(".request-list summary").first().click();
        await dialog.getByText(/Which step would you like/).waitFor();
        await click("Mark as discussed · Group 1, slip 1");
        await dialog.getByText("1 of 2 discussed").waitFor();
        await click("Take-home lesson");
        await p.getByRole("link", { name: "Save offline lesson" }).waitFor();
        await click("Class check");
        await result();
        const report = decodeURIComponent(
          (await dialog.locator("a").getAttribute("href")).split(",")[1],
        );
        assert.match(report, /SIMULATED EXAMPLE/);
        assert.match(report, /Help requests after a correct second answer — 1/);
        assert.match(report, /Requests marked discussed by teacher — 1/);
        assert.match(report, /Requests still open — 1/);
        assert.match(report, /Changed to correct — 3/);
        assert.match(report, /Changed to incorrect — 1/);
      }
      await click("Feedback cards");
      assert.equal(await dialog.locator("article").count(), 6);
      await dialog
        .getByText(/Simulated/)
        .first()
        .waitFor();
      if (engine === "chrome") {
        if (!k) await shot("sample-cards");
        const path = out + "/sample-feedback-" + k + ".pdf";
        await p.emulateMedia({ media: "print" });
        await p.pdf({ path, format: "A4", printBackground: true });
        assert.match(
          execFileSync("pdfinfo", [path], { encoding: "utf8" }),
          /Pages:\s+1\b/,
        );
        await p.setViewportSize({ width: 794, height: 1123 });
        assert.match(
          await p.locator(".feedback-pages").innerText(),
          /Simulated/,
        );
        assert.ok(
          await p
            .locator(".feedback-pages article")
            .evaluateAll(
              (cards) =>
                cards.length === 6 &&
                cards.every((c) => c.clientHeight >= c.scrollHeight - 1),
            ),
        );
        await p.setViewportSize({ width: 390, height: 844 });
        await p.emulateMedia({ media: null });
      }
      await click("Results");
      await click("Start a real session");
    }
    console.log(
      engine,
      "PASS 3 topics, six photo reads, follow-up, correction, matched results, simulation disclosure",
    );
    await click("All lessons");
    await click(/Right triangles/);
    await click("Start class check");
    await click("Enter by hand");
    await click("Slip 1, B");
    await click("Slip 3, C");
    await click("Group");
    await click("Slip 1, D");
    await click("Review 3 answers");
    await click("Check again");
    await click("Enter by hand");
    await click("Slip 1, A");
    await click("Slip 2, C");
    await click("Slip 1, help");
    await p.getByLabel("Group", { exact: true }).selectOption("1");
    await click("Slip 1, A");
    await click("Slip 1, help");
    await click("Review 3 answers");
    await dialog.locator(".request-list summary").nth(1).click();
    await click("Mark as discussed · Group 2, slip 1");
    await dialog.getByText("0 → 2 correct").waitFor();
    await dialog.getByText(/2 slips with both answers. 2 unpaired/).waitFor();
    assert.doesNotMatch(
      await dialog.locator("a").getAttribute("href"),
      /SIMULATED/,
    );
    assert.deepEqual(errors, []);
    console.log(
      engine,
      "PASS two groups, same slot number, missing slips and separate reports",
    );
    await p.reload();
    await dialog.getByText("0 → 2 correct").waitFor();
    await dialog.getByText("1 of 2 discussed").waitFor();
    await click("Marks");
    await click("Slip 1, help");
    await click("Review 3 answers");
    await dialog.getByText("1 of 1 discussed").waitFor();
    await click("Marks");
    await p.getByLabel("Group", { exact: true }).selectOption("1");
    await click("Slip 1, B");
    await click("Review 3 answers");
    await dialog.getByText("0 of 1 discussed").waitFor();
    await click("Feedback cards");
    await shot("cards");
    await dialog.getByText("Group 2 · Slip 1", { exact: true }).waitFor();
    await click("Results");
    p.once("dialog", (d) => d.accept());
    await click("Finish and clear");
    if (engine !== "chrome") continue;
    await p.reload();
    await click(/Right triangles/);
    await click("Start class check");
    // Independent source of pixels: print the actual SVG page, rasterize with
    // Poppler, find long horizontal frame edges and shade the circles by hand in code.
    execFileSync("pdftoppm", [
      "-singlefile",
      "-r",
      "154",
      "-png",
      out + "/slips-0.pdf",
      out + "/slips-proof",
    ]);
    const src =
      "data:image/png;base64," +
      readFileSync(out + "/slips-proof.png").toString("base64");
    const paper = async (
      angle,
      size,
      bad = false,
      shift = false,
      variant = 0,
    ) =>
      Buffer.from(
        await p.evaluate(
          async ({ src, angle, size, bad, shift, variant }) => {
            const testHelp = variant;
            variant = Math.max(0, variant);
            const im = new Image();
            im.src = src;
            await im.decode();
            const can = document.createElement("canvas"),
              w = (can.width = im.width),
              h = (can.height = im.height);
            const ctx = can.getContext("2d");
            ctx.drawImage(im, 0, 0);
            const { data } = ctx.getImageData(0, 0, w, h);
            const frames = [];
            for (let y = 0; y < h; y++) {
              let x0 = 0;
              for (let x = 0; x < w; x++)
                if (data[4 * (y * w + x)] > 100) {
                  if (
                    x - x0 > w * 0.31 &&
                    (!frames.length ||
                      y - frames.at(-1).y > h * 0.019 ||
                      x0 - frames.at(-1).x > w * 0.3)
                  ) {
                    if (
                      frames.every(
                        (a) =>
                          Math.abs(a.y - y) > 20 || Math.abs(a.x - x0) > 20,
                      )
                    )
                      frames.push({ x: x0, y, width: x - x0 });
                  }
                  x0 = x + 1;
                }
            }
            if (frames.length !== 12) throw Error(JSON.stringify(frames));
            let i = 0;
            for (const { x, y, width } of frames.filter((_, i) => i % 4 < 2)) {
              ctx.save();
              ctx.translate(x, y);
              ctx.scale(width / 400, width / 400);
              function mark(col, row, tone) {
                ctx.fillStyle = tone;
                ctx.beginPath();
                ctx.ellipse(
                  101 +
                    80 * col +
                    (variant > 0 ? ((variant * 3 + i) % 7) - 3 : 0),
                  105 +
                    72 * row +
                    (variant > 0 ? ((variant + 3 * i) % 7) - 3 : 0),
                  15,
                  17,
                  0.35,
                  0,
                  2 * Math.PI,
                );
                ctx.fill();
              }
              if (!bad || i !== 3)
                mark(
                  shift && i === 0 ? 1 : (i + variant) % 4,
                  0,
                  bad && i === 4 ? "#ababab" : "#3b3a39",
                );
              if (bad && i === 2) mark(0, 0, "#333");
              mark((i + 1) % 4, 1, "#494541");
              if (testHelp === -2) {
                ctx.fillStyle = "white";
                ctx.fillRect(310, 208, 58, 39);
              } else if ((i + Math.max(variant, 0)) % 2 === 0) {
                ctx.fillStyle = testHelp === -1 && i === 2 ? "#aaa" : "#343438";
                ctx.beginPath();
                ctx.ellipse(
                  345 + (variant > 0 ? (i % 3) - 1 : 0),
                  228,
                  11,
                  12,
                  0.1,
                  0,
                  Math.PI * 2,
                );
                ctx.fill();
              }
              ctx.restore();
              i++;
            }
            const out = document.createElement("canvas");
            out.width = out.height = size;
            const g = out.getContext("2d");
            g.fillStyle = "#b7a994";
            g.fillRect(0, 0, size, size);
            g.translate(size / 2, size / 2);
            g.rotate((angle * Math.PI) / 180);
            const scale = (size * 0.86) / h;
            g.scale(scale, scale);
            g.transform(
              1,
              0.03,
              variant ? ((variant % 9) - 4) * 0.032 : 0.07,
              1,
              0,
              0,
            );
            if (variant && variant % 3 === 0) g.filter = "blur(0.7px)";
            g.drawImage(can, -w / 2, -h / 2);
            const tint = g.createLinearGradient(-w / 2, 0, w / 2, 0);
            tint.addColorStop(
              0,
              variant
                ? "rgba(10,5,0," + (0.08 + 0.055 * (variant % 7)) + ")"
                : "#10080037",
            );
            tint.addColorStop(1, "#120c0300");
            g.fillStyle = tint;
            g.fillRect(-w / 2, -h / 2, w, h);
            return out
              .toDataURL(
                "image/jpeg",
                variant ? 0.45 + 0.09 * (variant % 6) : 0.77,
              )
              .split(",")[1];
          },
          { src, angle, size, bad, shift, variant },
        ),
        "base64",
      );
    if (process.env.STRESS) {
      const fs = await import("node:fs");
      const outHelp = [];
      for (const size of [512, 720, 1024, 1440]) {
        for (let j = 1; j <= 24; j++) {
          const jpg = await paper(j * 15, size, false, false, j);
          await upload(jpg);
          await p.waitForFunction(
            () =>
              !!document.querySelector(".inspect img") ||
              !!document.querySelector("dialog [role=alert]"),
          );
          const picks = await selected();
          if (picks.length && picks.some((x) => x >= 0)) {
            await click(/^Review [0-9]+ answers?$/);
            await click("Check again");
            await upload(jpg);
            await p.waitForFunction(
              () =>
                !!document.querySelector(".inspect img") ||
                !!document.querySelector("dialog [role=alert]"),
            );
          }
          const message = await p.locator(".review [role=status]").innerText();
          const missing =
            message
              .match(/read slip numbers ([0-9, ]+)\./)?.[1]
              .split(", ")
              .map(Number) ?? [];
          const result = (await helpRead()).map((v, i) =>
            missing.includes(i + 1) ? "unread" : v,
          );
          assert.equal(result.length, 6);
          outHelp.push({
            size,
            angle: j * 15,
            expected: Array.from({ length: 6 }, (_, k) => (k + j) % 2 === 0),
            result,
          });
          if (picks.some((x) => x >= 0)) p.once("dialog", (d) => d.accept());
          await click("Start over");
          await click("Start class check");
        }
        fs.writeFileSync(
          out + "/help-optics.json",
          JSON.stringify(outHelp, null, 2),
        );
        console.log("Completed H", size);
        assert.ok(
          outHelp.every((row) =>
            row.result.every(
              (v, i) =>
                v === "unread" ||
                v === "mixed" ||
                v === String(row.expected[i]),
            ),
          ),
        );
        assert.ok(
          outHelp
            .filter((o) => o.size === size)
            .flatMap((o) => o.result)
            .filter((v) => v === "unread" || v === "mixed").length <= 6,
        );
      }
    }
    if (process.env.STRESS) {
      const logs = [];
      for (const size of [512, 720, 1024, 1440]) {
        let correct = 0,
          unread = 0,
          errors = 0,
          complete = 0;
        for (let i = 1; i <= 24; i++) {
          const jpeg = await paper(i * 15, size, false, false, i);
          const start = Date.now();
          await upload(jpeg);
          await p.waitForFunction(
            () =>
              !!document.querySelector(".inspect img") ||
              !!document.querySelector("dialog [role=alert]"),
          );
          const picks = await selected();
          const ms = Date.now() - start;
          const target = Array.from({ length: 6 }, (_, k) => (k + i) % 4);
          if (picks.join() === target.join()) complete++;
          logs.push({ size, angle: i * 15, picks, target, ms });
          for (let j = 0; j < 6; j++)
            if (picks[j] === target[j]) correct++;
            else if (picks[j] >= 0) errors++;
            else unread++;
          if (picks.length) {
            p.once("dialog", (d) => d.accept());
            await click("Start over");
            await click("Start class check");
          } else {
            await click("Start over");
            await click("Start class check");
          }
        }
        console.log({ size, complete, correct, unread, errors });
      }
      const fs = await import("node:fs");
      fs.writeFileSync(out + "/optics.json", JSON.stringify(logs, null, 2));
      assert.ok(
        logs.every((log) =>
          log.picks.every((v, i) => v < 0 || v === log.target[i]),
        ),
      );
    }
    for (const [a, z, bad] of [
      [0, 1450, true],
      [7, 1024, false],
      [-11, 1330, false],
      [90, 1550, false],
      [180, 1400, false],
      [270, 1210, false],
    ]) {
      await upload(await paper(a, z, bad));
      await btn("Open slip photo").waitFor();
      await dialog.locator("img").waitFor();
      assert.deepEqual(
        await selected(),
        bad ? [0, 1, -1, -1, -1, 1] : [0, 1, 2, 3, 0, 1],
      );
      if (bad)
        assert.equal(
          await p.locator(".class-entry span").filter({ hasText: "?" }).count(),
          2,
        );
      console.log(
        "PASS rasterized PDF",
        a,
        z,
        bad ? "blank, double and faint excluded" : "6 detected",
      );
    }
    await click("Review 6 answers");
    await click("Check again");
    await upload(await paper(0, 1450, false, true));
    await dialog.getByText(/first answer differs/).waitFor();
    await upload(await paper(0, 1450));
    await btn("Review 6 answers").waitFor();
    assert.deepEqual(await selected(), [1, 2, 3, 0, 1, 2]);
    console.log("PASS mismatched first marks rejected and second row decoded");
    assert.deepEqual(await helpRead(), [
      "true",
      "false",
      "true",
      "false",
      "true",
      "false",
    ]);
    await click("Slip 1, help");
    assert.equal((await helpRead())[0], "false");
    await p.reload();
    await btn("Slip 1, help").waitFor();
    assert.deepEqual(await helpRead(), [
      "false",
      "false",
      "true",
      "false",
      "true",
      "false",
    ]);
    const reread = async (image) => {
      const old = (await p.locator(".inspect img").count())
        ? await p.locator(".inspect img").getAttribute("src")
        : null;
      await upload(image);
      await p.waitForFunction((prev) => {
        const im = document.querySelector(".inspect img");
        return im && im.src !== prev;
      }, old);
    };
    await reread(await paper(0, 1450, false, false, -1));
    assert.equal((await helpRead())[2], "mixed");
    await reread(await paper(0, 1450, false, false, -2));
    assert.deepEqual(await helpRead(), Array(6).fill("false"));
    console.log(
      "PASS help flags, manual change, reload, faint marks, blank area on legacy slips",
    );
  } finally {
    await b.close();
  }
}
