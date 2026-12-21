import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readReturns, sheetNumber } from "../src/homeLogic";
import { topics, customTopic } from "../src/topics";
import { decode } from "../src/pack";
const triangle = topics[0];
const n = sheetNumber(triangle);
const fixtures = [
  ...topics,
  customTopic(decode(readFileSync("docs/grammar.loop", "utf8").trim())),
];
test("Four sheet numbers stay in sync with their student editions", () => {
  assert.deepEqual(fixtures.map(sheetNumber), ["9515", "7301", "5078", "3700"]);
  assert.notEqual(
    sheetNumber({ ...triangle, why: "This explanation changed." }),
    n,
  );
  assert.equal(sheetNumber(structuredClone(triangle)), n);
});
test("A correct choice never suppresses a request for help", () => {
  for (const t of fixtures) {
    const data = [..."ABCD"]
      .flatMap((a) =>
        [..."ABCD"].flatMap((b) =>
          ["H", "E"].map((c) => sheetNumber(t) + a + b + c),
        ),
      )
      .join("\n");
    const r = readReturns(t, data);
    assert.deepEqual(r.issues, []);
    assert.equal(r.rows.length, 32);
    assert.equal(r.repeated, false);
    assert.equal(r.requests.length, 16);
    assert.equal(r.lastCorrect, 8);
    assert.equal(r.correctWithHelp.length, 4);
    assert.equal(r.revisit.length, 12);
    assert.equal(r.discuss.length, 28);
    assert.ok(r.discuss.slice(0, 16).every((x) => x.help));
    assert.equal(new Set(r.discuss.map((x) => x.line)).size, 28);
  }
});
test("Spoken letters may be spaced. Wrong sheets, stray text and missing letters stay out", () => {
  const r = readReturns(
    triangle,
    [
      n + " b a h",
      "",
      n + "BAH",
      n + "AE",
      n + " BAH extra",
      "7301 CAE",
      n + " XBE",
      n + " D B e",
    ].join("\r\n"),
  );
  assert.deepEqual(
    r.rows.map((x) => x.line),
    [1, 3, 8],
  );
  assert.equal(r.repeated, true);
  assert.equal(r.issues.length, 4);
  assert.equal(r.correctWithHelp.length, 2);
  assert.equal(r.revisit[0].line, 8);
});
test("Keep two identical replies separate and flag any excess beyond the 36-reply batch", () => {
  const r = readReturns(
    triangle,
    Array(39)
      .fill(n + " CAE")
      .join("\n"),
  );
  assert.equal(r.rows.length, 36);
  assert.equal(r.issues.length, 3);
  assert.equal(r.discuss.length, 0);
  assert.ok(r.repeated);
});
