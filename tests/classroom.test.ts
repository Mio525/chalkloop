import { test } from "node:test";
import assert from "node:assert/strict";
import {
  collect,
  summarize,
  topics,
  followUp,
  helpMarks,
  followUps,
} from "../src/topics";
import { freshClass, restoreSession } from "../src/classSession";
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

test("Requests survive blank answers, stay separate from scores and respect group numbers", () => {
  const pairs = [
    [1, 0, 1],
    [0, blank, 1],
    [1, 1, uncertain],
    [2, 0],
  ];
  const res = followUps(topics[0], [pairs, [[2, 2, 1]]]);
  assert.deepEqual(
    res.asked.map((x) => [x.group, x.slip]),
    [
      [1, 1],
      [1, 2],
      [2, 1],
    ],
  );
  assert.equal(res.correct, 1);
  assert.equal(res.unclear, 1);
  assert.deepEqual(
    summarize(topics[0], pairs),
    summarize(
      topics[0],
      pairs.map((p) => p.slice(0, 2)),
    ),
  );
});
test("Duplicate H readings require review, missed slips retain previous marks", () => {
  const reading = { id: 1, marks: [1, 2] as [number, number], help: 1 };
  assert.deepEqual(
    helpMarks(
      [reading, reading, { ...reading, id: 2, help: blank }],
      [
        [1, 0, 1],
        [2, 2],
        [1, 1, 1],
        [0, 1],
      ],
    ),
    [1, uncertain, blank, blank],
  );
});
test("Both old and current class sessions restore, invalid request flags fail closed", () => {
  const s = { ...freshClass(), stage: "review", round: 1 };
  for (const h of [undefined, 1, uncertain, blank, 3]) {
    s.groups[0][0] = h === undefined ? [1, 0] : [1, 0, h];
    const out = restoreSession(JSON.stringify(s));
    if (h === 3) assert.equal(out.stage, "start");
    else assert.deepEqual(out.groups, s.groups);
  }
});

test("Only confirmed requests can restore a completed conversation", () => {
  const s = {
    ...freshClass(),
    stage: "result",
    round: 1,
    discussed: [0, 0, 1, 3, 24, -1, 1.1],
  };
  s.groups[0][0] = [0, 0, 1];
  s.groups[0][1] = [2, 1, uncertain];
  assert.deepEqual(restoreSession(JSON.stringify(s)).discussed, [0]);
  const { discussed, ...legacy } = s;
  assert.deepEqual(restoreSession(JSON.stringify(legacy)).discussed, []);
});
