import { useState, useLayoutEffect } from "react";
import { topics } from "./topics";
import { validate, type Lesson } from "./lesson";
export const freshClass = () => ({
  topic: 0,
  plan: undefined as Lesson | undefined,
  round: 0,
  group: 0,
  groups: [Array.from({ length: 6 }, () => [-1, -1])],
  demo: false,
  discussed: [] as number[],
  stage: "start",
  choice: -1,
});
export type Session = ReturnType<typeof freshClass>;
export const classKey = "chalkloop.session.v1";
export function restoreSession(raw: string | null): Session {
  try {
    if (!raw) return freshClass();
    const s: Session = JSON.parse(raw);
    const within = (n: number, max: number, min = 0) =>
      Number.isInteger(n) && n >= min && n <= max;
    if (
      !s ||
      s.demo !== false ||
      !["question", "review", "teach", "result", "support"].includes(s.stage) ||
      !within(s.round, 1) ||
      !within(s.topic, topics.length - 1) ||
      !within(s.choice, 3, -1) ||
      (s.stage === "teach" && s.round !== 0) ||
      (["support", "result"].includes(s.stage) && s.round !== 1) ||
      !Array.isArray(s.groups) ||
      !within(s.groups.length, 6, 1) ||
      !within(s.group, s.groups.length - 1) ||
      !s.groups.every(
        (g) =>
          Array.isArray(g) &&
          g.length === 6 &&
          g.every(
            (p) =>
              Array.isArray(p) &&
              (p.length === 2 ||
                (p.length === 3 && [-2, -1, 1].includes(p[2]))) &&
              p.slice(0, 2).every((v) => within(v, 3, -2)),
          ),
      ) ||
      (s.plan !== undefined && !validate(s.plan).plan)
    )
      return freshClass();
    // Older sessions contain only the two answers per slip.
    s.discussed = Array.from(
      new Set(Array.isArray(s.discussed) ? s.discussed : []),
    ).filter(
      (id) =>
        within(id, 35) && s.groups[Math.floor(id / 6)]?.[id % 6]?.[2] === 1,
    );
    return s;
  } catch {
    return freshClass();
  }
}
export function useClassSession() {
  const [s, set] = useState(() => {
    try {
      return restoreSession(sessionStorage.getItem(classKey));
    } catch {
      return freshClass();
    }
  });
  const [protectedTab, ok] = useState(true);
  useLayoutEffect(() => {
    try {
      if (s.demo || s.stage === "start") sessionStorage.removeItem(classKey);
      else sessionStorage.setItem(classKey, JSON.stringify(s));
      ok(true);
    } catch {
      ok(false);
      try {
        sessionStorage.removeItem(classKey);
      } catch {
        /* storage disabled */
      }
    }
  }, [s]);
  return [s, set, protectedTab] as const;
}
