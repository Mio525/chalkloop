export type Mark = {
  c: number;
  p: number[];
  t?: string;
  size?: number;
  r?: number;
};
export type Quiz = { prompt: string; answer: string; why: string };
export type Step = { name: string; note: string; marks: Mark[]; quiz?: Quiz };
export type Lesson = { title: string; steps: Step[] };
export const blank = (title: string): Lesson => ({
  title,
  steps: [{ name: "Step 1", note: "", marks: [] }],
});
const pen = (c: number, ...p: number[]): Mark => ({ c, p });
const text = (c: number, x: number, y: number, t: string, size = 84): Mark => ({
  c,
  p: [x, y],
  t,
  size,
});
export const sample: Lesson = {
  title: "The Pythagorean theorem",
  steps: [
    {
      name: "Draw the triangle",
      note: "Draw a right triangle and label the sides 3, 4, and c.",
      marks: [
        pen(1, 130, 407, 130, 367, 172, 367, 172, 407),
        pen(0, 130, 407, 129, 135, 492, 407, 130, 407),
        text(1, 61, 303, "3"),
        text(1, 267, 476, "4"),
        text(1, 323, 252, "c?"),
      ],
    },
    {
      name: "Apply the formula",
      note: "Use the Pythagorean theorem a² + b² = c² and substitute 3 and 4.",
      marks: [
        text(0, 529, 205, "a² + b² = c²", 96),
        pen(1, 888, 105, 894, 79),
        pen(1, 907, 113, 922, 91),
        pen(1, 921, 127, 943, 114),
        pen(2, 679, 239, 680, 255, 687, 270, 704, 286, 722, 295),
        pen(2, 699, 293, 722, 295, 714, 274),
        text(1, 522, 387, "3² + 4² = ?", 96),
        pen(1, 829, 418, 854, 410, 881, 407),
        pen(1, 840, 431, 860, 424, 878, 421),
      ],
    },
    {
      name: "Find the missing side",
      note: "Calculate c by evaluating 3² + 4² and taking the square root.",
      marks: [text(2, 541, 477, "c = √25 = 5", 72)],
      quiz: {
        prompt: "What is the length of c?",
        answer: "5",
        why: "9 + 16 = 25. A length is positive, so take the positive square root.",
      },
    },
  ],
};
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
