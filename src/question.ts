import { encode } from "./pack";
import type { Lesson } from "./lesson";

// A question is a pointer into a particular version of a lesson.
// No student ID, submitted answer, free text or timestamp travels with it.
export const prompts = [
  "Where did this come from?",
  "Why does this work?",
  "Can you show another example?",
  "What should I try next?",
];
export type Pin = {
  step: number;
  hidden: boolean;
  x: number;
  y: number;
  kind: number;
};
export type Question = Pin & { id: string };
export const prefix = "Q1.";
const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
// Editing replaces a lesson object. Repeated camera reads can reuse its ID.
const versions = new WeakMap<Lesson, string>();
export function lessonId(lesson: Lesson) {
  const previous = versions.get(lesson);
  if (previous) return previous;
  const id = encode(lesson).split(".")[1];
  versions.set(lesson, id);
  return id;
}

// Odd weights let the check character catch any one changed base-32 digit.
function check(body: string) {
  let n = 0;
  for (let i = 0; i < body.length; i++)
    n += (i * 2 + 1) * alphabet.indexOf(body[i]);
  return alphabet[n % 32];
}

export function questionCode(id: string, { step, hidden, x, y, kind }: Pin) {
  if (
    !/^[a-f0-9]{8}$/.test(id) ||
    ![step, x, y, kind].every(Number.isInteger) ||
    step < 0 ||
    step > 31 ||
    x < 0 ||
    x > 127 ||
    y < 0 ||
    y > 127 ||
    kind < 0 ||
    kind > 3
  )
    throw Error("Invalid question.");
  // 32 bits for the lesson, 5 for the step, 1 for the quiz state,
  // 7 per axis, and 2 for the selected question. Keep one reserved bit.
  let value = BigInt("0x" + id);
  for (const [width, n] of [
    [5, step],
    [1, +hidden],
    [7, x],
    [7, y],
    [2, kind],
  ])
    value = (value << BigInt(width)) | BigInt(n);
  let body = "";
  for (let i = 0; i < 11; i++) {
    body = alphabet[Number(value & 31n)] + body;
    value >>= 5n;
  }
  return body + check(body);
}
export function readQuestion(input: string): Question {
  const s = input
    .trim()
    .toUpperCase()
    .replace(/^Q1\./, "")
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  const body = s.slice(0, 11);
  if (
    s.length !== 12 ||
    [...s].some((c) => !alphabet.includes(c)) ||
    check(body) !== s[11] ||
    alphabet.indexOf(s[0]) >= 16
  )
    throw Error("Check all 12 characters and try again.");
  let v = 0n;
  for (const ch of body) v = v * 32n + BigInt(alphabet.indexOf(ch));
  const take = (bits: bigint) => {
    const n = Number(v & ((1n << bits) - 1n));
    v >>= bits;
    return n;
  };
  const kind = take(2n),
    y = take(7n),
    x = take(7n),
    hidden = !!take(1n),
    step = take(5n);
  return { id: v.toString(16).padStart(8, "0"), step, hidden, x, y, kind };
}
export function locate(lessons: Lesson[], pin: Question) {
  const i = lessons.findIndex((l) => lessonId(l) === pin.id);
  const step = lessons[i]?.steps[pin.step];
  if (!step || (!step.quiz && pin.hidden))
    throw Error(
      "This question needs the original lesson. Open that version in this browser, then try the code again.",
    );
  return i;
}
