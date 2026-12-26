import {
  validate,
  type Check,
  type Lesson,
  type Mark,
  type Plan,
} from "./lesson";
import { blank, uncertain, type Reading } from "./slips";
export const letters = "ABCD";
export type Topic = {
  secondWhy: string;
  custom?: boolean;
  hints?: string[];
  challenge?: [string, string];
  name: string;
  checks: [Check, Check];
  ideas: [string, string][];
  drawing: Mark[];
  reveal: Mark[];
  why: string;
  quiz: string;
  answer: string;
  reason: string;
};
const line = (c: number, ...p: number[]): Mark => ({ c, p });
const label = (x: number, y: number, t: string, c = 0, size = 64): Mark => ({
  c,
  p: [x, y],
  t,
  size,
});
export const topics: Topic[] = [
  {
    name: "Right triangles",
    hints: [
      "",
      "What units do you get from 5 × 12? The diagonal is a length.",
      "If 169 tiles form a square, how many touch just one edge?",
      "Is a straight shortcut as long as walking along both edges?",
    ],
    challenge: [
      "A ladder reaches a window 8 m up. Its foot is 6 m from the wall. How long is the ladder? Draw the triangle.",
      "Check · 6² + 8² = 100. A square with 100 tiles has 10 along one edge. The ladder is 10 m long.",
    ],
    secondWhy:
      "A 5 by 12 field has diagonal √(25 + 144) = 13 m. Trace the shortcut, then compare it with walking along both edges.",
    checks: [
      {
        question:
          "A right triangle has legs 3 and 4. How long is the hypotenuse?",
        options: ["7", "25", "5", "12"],
        key: 2,
      },
      {
        question:
          "A rectangular field is 5 m by 12 m. How long is its diagonal in metres?",
        options: ["13", "60", "169", "17"],
        key: 0,
      },
    ],
    ideas: [
      [
        "Two edges or one?",
        "Trace the path around two edges. Is the straight shortcut as long as that walk?",
      ],
      [
        "Area or length?",
        "25 counts tiles in the whole square. How many touch just one edge?",
      ],
      [
        "Why does 5 work?",
        "Ask someone to justify 5 without naming the theorem. How many tiles would cover a square of side 5?",
      ],
      [
        "What does 12 measure?",
        "Multiplying 3 by 4 gives the area of a rectangle. Which two squares do we need instead?",
      ],
    ],
    drawing: [
      line(0, 104, 70, 454, 70, 454, 420, 104, 420, 104, 70),
      ...Array.from({ length: 4 }, (_, i) =>
        line(0, 174 + i * 70, 70, 174 + i * 70, 420),
      ),
      ...Array.from({ length: 4 }, (_, i) =>
        line(0, 104, 140 + i * 70, 454, 140 + i * 70),
      ),
      label(526, 166, "3² + 4²"),
      label(526, 260, "= 25 tiles", 1),
    ],
    reveal: [line(1, 104, 420, 454, 420), label(532, 386, "5 per edge", 2)],
    why: "The square on the long side has 9 + 16 = 25 tiles. Five rows of five fill it. Its side is 5.",
    quiz: "A square covers 36 unit tiles. How long is one edge?",
    answer: "6",
    reason: "Six rows of six make 36 tiles.",
  },
  {
    name: "Adding fractions",
    hints: [
      "Are halves and thirds the same size? Try making equal pieces.",
      "",
      "Where are the extra pieces from the half metre?",
      "Could the new ribbon be shorter than the original third?",
    ],
    challenge: [
      "You mix ⅓ cup of oats with ¼ cup of seeds. How many cups in all? Draw equal pieces.",
      "Check · A third is 4 twelfths and a quarter is 3 twelfths. The mixture fills 7/12 cup.",
    ],
    secondWhy:
      "Cut the ribbon into sixths. One third is two sixths and one half is three sixths. Together they make five sixths.",
    checks: [
      {
        question: "You pour ½ cup and then ¼ cup. How much is in the bowl?",
        options: ["2/6", "2/4", "1/6", "3/4"],
        key: 3,
      },
      {
        question: "A ribbon is ⅓ metre long. Add ½ metre. How long is it now?",
        options: ["2/5", "5/6", "2/6", "1/5"],
        key: 1,
      },
    ],
    ideas: [
      [
        "What size is a piece?",
        "Halves and quarters have different sizes. How could you cut both into equal pieces?",
      ],
      [
        "How many quarters?",
        "Is one half the same as one quarter? Cover half the strip with quarters.",
      ],
      [
        "Could the sum be smaller?",
        "You already have half a cup. Would adding more make the amount less than half?",
      ],
      [
        "Can you show it?",
        "Cover the same length two ways. Where did the third quarter come from?",
      ],
    ],
    drawing: [
      line(0, 110, 130, 890, 130, 890, 350, 110, 350, 110, 130),
      line(0, 500, 130, 500, 350),
      line(0, 695, 130, 695, 350),
      label(254, 276, "1/2", 1, 85),
      label(544, 276, "1/4", 2),
    ],
    reveal: [
      line(1, 305, 130, 305, 218),
      line(1, 305, 308, 305, 350),
      label(164, 444, "2/4 + 1/4 = 3/4", 2),
    ],
    why: "Half the strip covers two of the four equal spaces. One more quarter makes three quarters.",
    quiz: "How many eighths make one half? Enter a whole number.",
    answer: "4",
    reason: "There are eight equal parts. Half of eight is four.",
  },
  {
    name: "Discounts",
    hints: [
      "Is $12 the saving or the amount to pay?",
      "Should a sale price be higher than the price tag?",
      "",
      "Does 20% mean $20 on every price tag?",
    ],
    challenge: [
      "A $45 backpack is 20% off. You pay with $40. How much change do you get?",
      "Check · One fifth of $45 is $9. You pay $36. Your change is $4.",
    ],
    secondWhy:
      "A fifth of $60 is $12. That is the saving. Taking it away from $60 leaves $48 to pay.",
    checks: [
      {
        question: "A $40 backpack is 25% off. How much do you pay?",
        options: ["$30", "$10", "$15", "$50"],
        key: 0,
      },
      {
        question: "A $60 jacket is 20% off. What is the sale price?",
        options: ["$12", "$72", "$48", "$40"],
        key: 2,
      },
    ],
    ideas: [
      [
        "Explain the price",
        "Split the total into four parts. Which part does the store take off?",
      ],
      [
        "Savings or price?",
        "Ten dollars is the discount. If you hand over $40 and get $10 back, how much did you spend?",
      ],
      [
        "Percent or dollars?",
        "25% means a quarter of the price. Would 25% off always take away $25?",
      ],
      [
        "Which direction?",
        "A discount lowers the price. Should you pay more than the price on the tag?",
      ],
    ],
    drawing: [
      line(0, 88, 172, 912, 172, 912, 331, 88, 331, 88, 172),
      ...Array.from({ length: 3 }, (_, i) =>
        line(0, 294 + i * 206, 172, 294 + i * 206, 331),
      ),
      ...Array.from({ length: 4 }, (_, i) => label(134 + i * 206, 272, "$10")),
      label(360, 109, "$40 total", 1),
    ],
    reveal: [
      line(3, 729, 190, 889, 311),
      line(3, 729, 311, 889, 190),
      label(184, 436, "Pay 3 × $10 = $30", 2),
    ],
    why: "25% of $40 is one of four equal $10 parts. Remove it. The three remaining parts cost $30.",
    quiz: "Half off an $18 ticket. How many dollars do you pay?",
    answer: "9",
    reason: "Half of 18 is 9. Subtract 9 from 18.",
  },
];
export function createPlan(
  title: string,
  plan: Plan,
  sketch?: Mark[],
  reveal?: Mark[],
): Lesson {
  const q = plan.checks[0];
  const marks = sketch?.length
    ? sketch
    : q.options.flatMap((o, i) => [
        label(54, 105 + i * 105, letters[i], 1, 60),
        label(
          160,
          105 + i * 105,
          o,
          0,
          Math.min(60, Math.floor(800 / Math.max(1, o.length))),
        ),
      ]);
  return validate({
    title,
    plan,
    steps: [
      { name: "First question", note: q.question, marks },
      {
        name: "Reasoning",
        note: plan.why,
        marks: sketch?.length
          ? (reveal ?? [])
          : [line(2, 39, 124 + q.key * 105, 121, 124 + q.key * 105)],
      },
    ],
  });
}
export function customTopic(l: Lesson): Topic {
  const p = l.plan!;
  return {
    name: l.title,
    custom: true,
    checks: p.checks,
    ideas: p.prompts.map((x, i) => [l.title + " · " + letters[i], x]),
    drawing: l.steps[0].marks,
    reveal: l.steps[1].marks,
    why: p.why,
    secondWhy: p.secondWhy,
    quiz: "",
    answer: "",
    reason: "",
  };
}
export function followUp(t: Topic, choice: number): Lesson {
  const [title, note] = t.ideas[choice];
  if (t.custom)
    return {
      title,
      steps: [
        {
          name: "Think aloud",
          note: t.checks[0].question + " " + note,
          marks: t.drawing,
        },
        { name: "Look again", note: t.why, marks: t.reveal },
      ],
    };
  return {
    title,
    steps: [
      { name: "Think aloud", note, marks: t.drawing },
      { name: "Look again", note: t.why, marks: t.reveal },
      {
        name: "Your turn",
        note: "Explain how you know.",
        marks: [],
        quiz: { prompt: t.quiz, answer: t.answer, why: t.reason },
      },
    ],
  };
}
export const emptyRows = () => Array.from({ length: 6 }, () => [blank, blank]);
export function collect(readings: Reading[], round: number) {
  const batch = emptyRows();
  const seen = new Set<number>();
  for (const { id, marks } of readings) {
    batch[id][round] = seen.has(id) ? uncertain : marks[round];
    seen.add(id);
  }
  return batch.map((r) => r[round]);
}
export function summarize(t: Topic, rows: number[][]) {
  const counts = (r: number) =>
    [0, 1, 2, 3].map((x) => rows.filter((a) => a[r] === x).length);
  const first = counts(0),
    last = counts(1),
    [p, q] = t.checks;
  const max = Math.max(...first.map((x, i) => (i === p.key ? 0 : x)));
  const focus = max
    ? first.flatMap((x, i) => (i !== p.key && x === max ? [i] : []))
    : [p.key];
  const paired = rows.filter(([a, b]) => a >= 0 && b >= 0);
  const before = paired.filter(([a]) => a === p.key).length,
    after = paired.filter(([, b]) => b === q.key).length;
  const improved = paired.filter(([a, b]) => a !== p.key && b === q.key).length;
  const slipped = paired.filter(([a, b]) => a === p.key && b !== q.key).length;
  return {
    first,
    last,
    focus,
    matched: paired.length,
    before,
    after,
    improved,
    slipped,
    unpaired: rows.filter(([a, b]) => a >= 0 !== b >= 0).length,
  };
}

export function helpMarks(readings: Reading[], group: number[][]) {
  return group.map((pair, i) => {
    const found = readings.filter((x) => x.id === i);
    if (!found.length) return pair[2] ?? blank;
    return found.length === 1 ? (found[0].help ?? blank) : uncertain;
  });
}
export function followUps(t: Topic, groups: number[][][]) {
  const flags = groups.flatMap((group, g) =>
    group.flatMap(([first, second, help], i) =>
      help === 1 || help === uncertain
        ? [
            {
              group: g + 1,
              slip: i + 1,
              first,
              second,
              check: help === uncertain,
              correct: second === t.checks[1].key,
            },
          ]
        : [],
    ),
  );
  const asked = flags.filter((x) => !x.check);
  return {
    flags,
    asked,
    correct: asked.filter((x) => x.correct).length,
    unclear: flags.length - asked.length,
  };
}
