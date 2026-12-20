import { test } from "node:test";
import assert from "node:assert/strict";
import { collect, summarize, topics, followUp } from "../src/topics";
import { blank, uncertain } from "../src/slips";
import { encode, frames, Collector } from "../src/pack";
test("Class check matches only complete pairs and accounts for reversals", () => {
  const s = summarize(topics[0], [
    [2, 0],
    [2, 1],
    [1, 0],
    [3, 2],
    [0, blank],
    [uncertain, 0],
    [blank, blank],
  ]);
  assert.deepEqual(
    [s.matched, s.before, s.after, s.improved, s.slipped, s.unpaired],
    [4, 2, 2, 1, 1, 2],
  );
  assert.deepEqual(s.focus, [0, 1, 3]);
  assert.deepEqual(s.first, [1, 1, 2, 1]);
  assert.deepEqual(s.last, [3, 1, 1, 0]);
});
test("Repeated slip numbers cannot silently double the count", () => {
  assert.deepEqual(
    collect(
      [
        { id: 2, marks: [0, 1] },
        { id: 2, marks: [0, 1] },
        { id: 0, marks: [2, 1] },
      ],
      0,
    ),
    [2, -1, -2, -1, -1, -1],
  );
});
test("Answer keys, suggested topics and every follow-up survive a missing tab", () => {
  assert.deepEqual(
    topics.map((t) => t.checks.map((q) => q.options[q.key])),
    [
      ["5", "13"],
      ["3/4", "5/6"],
      ["$30", "$48"],
    ],
  );
  for (const t of topics)
    for (let i = 0; i < 4; i++) {
      assert.deepEqual(summarize(t, [[i, blank]]).focus, [i]);
      const l = followUp(t, i),
        codes = frames(encode(l));
      assert.equal(codes.length, 3);
      for (let j = 0; j < 3; j++) {
        const c = new Collector();
        c.add(codes[(j + 1) % 3]);
        assert.deepEqual(c.add(codes[(j + 2) % 3]), l);
      }
    }
});
