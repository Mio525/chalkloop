// Independent lesson fixture. Never imported by the viewer.
import { encode, frames } from "../src/pack";
import { writeFileSync } from "node:fs";
import type { Lesson } from "../src/lesson";
const lesson: Lesson = {
  title: "The courtyard shortcut",
  steps: [
    {
      name: "Walk around",
      note: "The school courtyard measures 8 m by 6 m. Walk from A to B along the gold path. How far is that?",
      marks: [
        { c: 0, p: [265, 70, 745, 70, 745, 430] },
        { c: 1, p: [265, 70, 265, 430, 745, 430] },
        { c: 0, p: [265, 398, 297, 398, 297, 430] },
        { c: 0, p: [180, 85], t: "A", size: 62 },
        { c: 0, p: [782, 449], t: "B", size: 62 },
        { c: 1, p: [132, 265], t: "6 m", size: 60 },
        { c: 1, p: [457, 491], t: "8 m", size: 60 },
      ],
    },
    {
      name: "Cut across",
      note: "The long way is 14 m. The green path goes straight from A to B. Find its length using the right triangle.",
      marks: [
        { c: 2, p: [265, 70, 745, 430] },
        { c: 2, p: [544, 222], t: "?", size: 76 },
        { c: 2, p: [265, 70], r: 11 },
        { c: 2, p: [745, 430], r: 11 },
      ],
    },
    {
      name: "Compare the routes",
      note: "Subtract the length of the shortcut from 14 m.",
      marks: [],
      quiz: {
        prompt:
          "Walk along two edges of a 6 m by 8 m courtyard or cut across diagonally. How many metres does the shortcut save? Enter a number.",
        answer: "4",
        why: "6² + 8² = 100. The diagonal is 10 m. You save 14 − 10 = 4 m.",
      },
    },
  ],
};
const data = encode(lesson);
if (frames(data).length !== 3) throw Error("Too large for one sheet");
console.log(atob(data.split(".")[2]).length, "bytes");
writeFileSync("docs/courtyard.loop", data);
