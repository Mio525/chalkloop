export const explanationLimit = 260;
export type Mark = {
  c: number;
  p: number[];
  t?: string;
  size?: number;
  r?: number;
};
export type Quiz = { prompt: string; answer: string; why: string };
export type Step = { name: string; note: string; marks: Mark[]; quiz?: Quiz };
export type Check = { question: string; options: string[]; key: number };
export type Plan = {
  checks: [Check, Check];
  prompts: string[];
  why: string;
  secondWhy: string;
};
export type Lesson = {
  plan?: Plan;
  title: string;
  reply?: {
    step: number;
    x: number;
    y: number;
    note: string;
    afterQuiz?: boolean;
  };
  triangle?: [number, number];
  steps: Step[];
};
export const blank = (title: string): Lesson => ({
  title,
  steps: [{ name: "Step 1", note: "", marks: [] }],
});
export function triangleLesson(a = 3, b = 4): Lesson {
  const area = a * a + b * b,
    length = Math.sqrt(area),
    exact = Number.isInteger(length);
  const answer = String(Number(length.toFixed(2)));
  return {
    title: "The Pythagorean theorem",
    triangle: [a, b],
    steps: [
      {
        name: "Build a right triangle",
        note: "The two short sides meet at 90°. The side opposite that angle is the hypotenuse, c.",
        marks: [],
      },
      {
        name: "Compare the areas",
        note: "Each side is the edge of a square. The two smaller areas add up to the largest.",
        marks: [],
      },
      {
        name: "Find the missing side",
        note: "Take the positive square root to turn the area back into a length.",
        marks: [],
        quiz: {
          prompt: exact
            ? "What is the length of c?"
            : "What is the length of c? Round to two decimal places.",
          answer,
          why: `${a * a} + ${b * b} = ${area}. The length is √${area} ${exact ? "=" : "≈"} ${answer}.`,
        },
      },
    ],
  };
}
export const sample = triangleLesson();
const isText = (s: unknown, n: number, empty = false) =>
  typeof s === "string" && s.length <= n && (empty || s.trim().length > 0);
export function validate(x: Lesson) {
  const fail = () => {
    throw Error("Invalid lesson or size limit reached.");
  };
  if (
    !x ||
    !isText(x.title, 80) ||
    !Array.isArray(x.steps) ||
    !x.steps.length ||
    x.steps.length > 32
  )
    fail();
  if (
    x.triangle !== undefined &&
    (!Array.isArray(x.triangle) ||
      x.triangle.length !== 2 ||
      !x.triangle.every((v) => Number.isInteger(v) && v >= 2 && v <= 9) ||
      x.steps.length < 3)
  )
    fail();
  if (x.plan !== undefined) {
    const p = x.plan;
    if (
      !p ||
      x.title.length > 50 ||
      x.triangle !== undefined ||
      x.reply !== undefined ||
      x.steps.length < 2 ||
      !Array.isArray(p.checks) ||
      p.checks.length !== 2 ||
      !Array.isArray(p.prompts) ||
      p.prompts.length !== 4 ||
      !p.prompts.every((v) => isText(v, 160)) ||
      !isText(p.why, explanationLimit) ||
      !isText(p.secondWhy, explanationLimit)
    )
      fail();
    for (const check of p.checks) {
      if (
        !check ||
        !isText(check.question, 105) ||
        !Number.isInteger(check.key) ||
        check.key < 0 ||
        check.key > 3 ||
        !Array.isArray(check.options) ||
        check.options.length !== 4 ||
        !check.options.every((v) => isText(v, 22)) ||
        new Set(check.options.map((v) => v.trim())).size !== 4
      )
        fail();
    }
    if (p.checks[0].question.trim() === p.checks[1].question.trim()) fail();
  }
  if (x.reply !== undefined) {
    const p = x.reply;
    if (
      !p ||
      !Number.isInteger(p.step) ||
      p.step < 0 ||
      p.step >= x.steps.length ||
      ![p.x, p.y].every((v) => Number.isInteger(v) && v >= 0 && v <= 127) ||
      (p.afterQuiz !== undefined && typeof p.afterQuiz !== "boolean") ||
      !isText(p.note, 220)
    )
      fail();
  }
  let count = 0;
  for (const s of x.steps) {
    if (
      !s ||
      !isText(s.name, 60) ||
      !isText(s.note, 300, true) ||
      !Array.isArray(s.marks)
    )
      fail();
    if (
      s.quiz !== undefined &&
      (!s.quiz ||
        !isText(s.quiz.prompt, 160) ||
        !isText(s.quiz.answer, 80) ||
        !isText(s.quiz.why, 300, true))
    )
      fail();
    for (const m of s.marks) {
      if (
        !m ||
        ++count > 1200 ||
        ![0, 1, 2, 3, 4].includes(m.c) ||
        !Array.isArray(m.p) ||
        m.p.length < 2 ||
        m.p.length > 4096 ||
        m.p.length % 2 ||
        !m.p.every(
          (v, i) => Number.isInteger(v) && v >= 0 && v <= (i % 2 ? 510 : 1000),
        )
      )
        fail();
      if (
        m.r !== undefined &&
        (!Number.isInteger(m.r) ||
          m.r < 1 ||
          m.r > 500 ||
          m.p.length !== 2 ||
          m.t !== undefined)
      )
        fail();
      if (
        m.t !== undefined &&
        (!isText(m.t, 60) ||
          m.p.length !== 2 ||
          !Number.isInteger(m.size) ||
          m.size! < 12 ||
          m.size! > 110)
      )
        fail();
    }
  }
  return x;
}
// Keep endpoints and points that noticeably deviate from a straight segment.
export function simplify(p: number[]) {
  const keep = new Set([0, p.length - 2]),
    stack = [[0, p.length - 2]];
  while (stack.length) {
    const [a, b] = stack.pop()!,
      dx = p[b] - p[a],
      dy = p[b + 1] - p[a + 1];
    let max = 2.25,
      best = -1;
    for (let i = a + 2; i < b; i += 2) {
      const x = p[i] - p[a],
        y = p[i + 1] - p[a + 1],
        u = Math.min(
          1,
          Math.max(0, (x * dx + y * dy) / (dx * dx + dy * dy || 1)),
        );
      const d = (x - u * dx) ** 2 + (y - u * dy) ** 2;
      if (d > max) {
        max = d;
        best = i;
      }
    }
    if (best > 0) {
      keep.add(best);
      stack.push([a, best], [best, b]);
    }
  }
  return [...keep].sort((a, b) => a - b).flatMap((i) => p.slice(i, i + 2));
}
