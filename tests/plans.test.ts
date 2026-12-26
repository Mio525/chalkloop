import { test } from "node:test";
import assert from "node:assert/strict";
import { freshClass, restoreSession } from "../src/classSession";
import { encode, frames, Collector } from "../src/pack";
import {
  createPlan,
  customTopic,
  followUp,
  topics,
  summarize,
} from "../src/topics";
import { validate, type Plan } from "../src/lesson";
import { nextSteps } from "../src/Support";
const source = topics[0];
const plan: Plan = {
  checks: source.checks,
  prompts: source.ideas.map((pair) => pair[1]),
  why: source.why,
  secondWhy: source.secondWhy,
};
const lesson = createPlan("Practice", plan);
test("Adapted lesson drawings and reveals stay separate through QR recovery", () => {
  for (const t of topics) {
    const teacher = createPlan(
      "New explanation",
      {
        checks: t.checks,
        prompts: t.ideas.map(([, text]) => text),
        why: "Revision",
        secondWhy: t.secondWhy,
      },
      t.drawing,
      t.reveal,
    );
    const collector = new Collector();
    const decoded = frames(encode(teacher))
      .slice(1)
      .reverse()
      .map((packet) => collector.add(packet))
      .at(-1);
    assert.deepEqual(decoded, teacher);
    const student = followUp(customTopic(decoded!), 1);
    assert.deepEqual(student.steps[0].marks, t.drawing);
    assert.deepEqual(student.steps[1].marks, t.reveal);
    assert.equal(student.steps[1].note, "Revision");
    assert.equal(student.plan, undefined);
  }
});
test("A teacher check survives each single missing block in reverse order", () => {
  const packets = frames(encode(lesson));
  assert.ok(packets.length >= 3);
  for (let i = 0; i < packets.length; i++) {
    const c = new Collector();
    const kept = packets.filter((_, j) => j !== i).reverse();
    const result = kept.map((data) => c.add(data)).at(-1);
    assert.deepEqual(result, lesson);
  }
});
test("A student replay omits the second question and key, including for maximum-length prompts", () => {
  const teacher = createPlan("T".repeat(50), {
    ...plan,
    prompts: Array(4).fill("x".repeat(160)),
    checks: [{ ...plan.checks[0], question: "Q".repeat(105) }, plan.checks[1]],
  });
  for (let i = 0; i < 4; i++) {
    const copy = validate(followUp(customTopic(teacher), i));
    assert.equal(copy.plan, undefined);
    assert.ok(copy.steps[0].note.includes("x".repeat(160)));
    assert.ok(!JSON.stringify(copy).includes(plan.checks[1].question));
  }
});
test("Invalid checks cannot enter a lesson or a saved class", () => {
  const bad = [
    { prompts: ["x"] },
    { checks: [] },
    { checks: [plan.checks[0], plan.checks[0]] },
    { checks: [{ ...plan.checks[0], key: 4 }, plan.checks[1]] },
    {
      checks: [
        { ...plan.checks[0], options: ["A", "B", "C", " A"] },
        plan.checks[1],
      ],
    },
  ];
  for (const patch of bad) {
    const broken = { ...lesson, plan: { ...plan, ...patch } } as typeof lesson;
    assert.throws(() => validate(broken));
    assert.deepEqual(
      restoreSession(
        JSON.stringify({ ...freshClass(), stage: "question", plan: broken }),
      ),
      freshClass(),
    );
  }
  assert.throws(() =>
    validate({ ...lesson, reply: { step: 0, x: 1, y: 1, note: "test" } }),
  );
});
test("Same-tab reload accepts only valid live checks and never restores sample answers", () => {
  const ok = { ...freshClass(), stage: "support", round: 1, plan: lesson };
  ok.groups[0][1] = [0, 1];
  assert.deepEqual(restoreSession(JSON.stringify(ok)), ok);
  for (const patch of [
    { stage: "other" },
    { demo: true },
    { round: 0 },
    { groups: [] },
    { group: 1 },
    { choice: 4 },
    { topic: -1 },
    { groups: [Array(6).fill([0, 4])] },
  ]) {
    assert.deepEqual(
      restoreSession(JSON.stringify({ ...ok, ...patch })),
      freshClass(),
    );
  }
  assert.deepEqual(restoreSession("{"), freshClass());
});
test("A full class keeps slot identities, unpaired marks and feedback separate", () => {
  const groups = Array.from({ length: 6 }, () => [
    [1, 0],
    [2, 2],
    [2, 0],
    [0, -1],
    [-2, 3],
    [-1, -1],
  ]);
  const summary = summarize(source, groups.flat());
  assert.deepEqual(
    [
      summary.matched,
      summary.before,
      summary.after,
      summary.improved,
      summary.slipped,
      summary.unpaired,
    ],
    [18, 12, 12, 6, 6, 12],
  );
  const cards = nextSteps(source, groups);
  assert.equal(cards.flat().filter(Boolean).length, 30);
  assert.deepEqual(
    cards[0].map((c) => c?.action),
    [
      "Try it another way",
      "Compare the questions",
      "Take it further",
      "Check in",
      "Try a different approach",
      undefined,
    ],
  );
  assert.match(cards[0][1]!.task, /169 tiles/);
});
