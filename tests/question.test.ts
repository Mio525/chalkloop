import test from "node:test";
import assert from "node:assert/strict";
import {
  locate,
  prefix,
  readQuestion,
  questionCode,
  lessonId,
} from "../src/question";
import { sample, triangleLesson } from "../src/lesson";
import { encode, decode } from "../src/pack";

test("Question keys retain all steps, quiz states and edge positions", () => {
  for (const id of ["00000000", "ffffffff", "00ab3def"]) {
    for (let step = 0; step < 32; step++)
      for (const x of [0, 1, 63, 127])
        for (const y of [0, 64, 127])
          for (const hidden of [false, true])
            for (let kind = 0; kind < 4; kind++) {
              const p = { step, hidden, x, y, kind };
              const s = questionCode(id, p);
              assert.equal(s.length, 12);
              assert.deepEqual(readQuestion(prefix + s), { id, ...p });
              assert.deepEqual(
                readQuestion(s.toLowerCase().match(/..../g)!.join("-")),
                { id, ...p },
              );
            }
  }
});
test("One mistyped base-32 character never redirects a question", () => {
  const code = questionCode("01234567", {
    step: 8,
    x: 7,
    y: 34,
    kind: 2,
    hidden: true,
  });
  for (let i = 0; i < code.length; i++)
    for (const c of "0123456789ABCDEFGHJKMNPQRSTVWXYZ") {
      if (c !== code[i])
        assert.throws(() =>
          readQuestion(code.slice(0, i) + c + code.slice(i + 1)),
        );
    }
  for (const s of ["", "hello", "1234", "XYZ!".repeat(3), "0".repeat(50)])
    assert.throws(() => readQuestion(s));
});
test("A marked question must match the version, step and quiz state", () => {
  const p = {
    id: lessonId(sample),
    step: 2,
    x: 30,
    y: 44,
    kind: 2,
    hidden: true,
  };
  assert.equal(locate([triangleLesson(4, 4), sample], p), 1);
  assert.throws(() => locate([triangleLesson(4, 4)], p));
  assert.throws(() => locate([sample], { ...p, step: 0 }));
  assert.throws(() => locate([sample], { ...p, step: 3 }));
});
test("Notes survive a lesson transfer and invalid reply locations are rejected", () => {
  const reply = {
    step: 2,
    x: 0,
    y: 127,
    note: "Which number multiplied by itself gives this area?",
  };
  const copy = { ...sample, reply };
  assert.deepEqual(decode(encode(copy)), copy);
  for (const invalid of [
    { step: 3 },
    { x: -1 },
    { y: 128 },
    { x: 0.1 },
    { note: "" },
    JSON.parse('{"afterQuiz":"false"}'),
    { note: "x".repeat(221) },
  ])
    assert.throws(() => encode({ ...copy, reply: { ...reply, ...invalid } }));
});
