import { validate, explanationLimit, type Lesson, type Plan } from "./lesson";

// Keep incomplete work separate from the teacher library and student exports.
// Each draft has its own key so typing never rewrites unrelated drawings.
export const draftPrefix = "chalkloop.check-draft.v1.";
export type PlanDraft = {
  id: string;
  page: number;
  title: string;
  data: Plan;
  board?: Lesson;
};

const text = (x: unknown, max: number) =>
  typeof x === "string" && x.length <= max;

export function readDrafts(): PlanDraft[] {
  const drafts: PlanDraft[] = [];
  let keys: string[];
  try {
    keys = Object.keys(sessionStorage).filter((key) =>
      key.startsWith(draftPrefix),
    );
  } catch {
    return [];
  }
  for (const key of keys) {
    try {
      const d: PlanDraft = JSON.parse(sessionStorage.getItem(key)!);
      if (
        typeof d.id !== "string" ||
        key !== draftPrefix + d.id ||
        ![0, 1, 2].includes(d.page) ||
        !text(d.title, 50) ||
        !Array.isArray(d.data.checks) ||
        d.data.checks.length !== 2 ||
        !d.data.checks.every(
          (q) =>
            text(q.question, 105) &&
            [-1, 0, 1, 2, 3].includes(q.key) &&
            Array.isArray(q.options) &&
            q.options.length === 4 &&
            q.options.every((v) => text(v, 22)),
        ) ||
        !Array.isArray(d.data.prompts) ||
        d.data.prompts.length !== 4 ||
        !d.data.prompts.every((v) => text(v, 160)) ||
        !text(d.data.why, explanationLimit) ||
        !text(d.data.secondWhy, explanationLimit)
      )
        continue;
      if (d.board) validate(d.board);
      drafts.push(d);
    } catch {
      // A corrupt or incompatible entry must not hide other work.
    }
  }
  return drafts;
}

export function draftName(d: PlanDraft) {
  return (
    d.title.trim() || d.data.checks[0].question.trim() || "Untitled lesson"
  );
}

export function forgetDraft(id: string) {
  try {
    sessionStorage.removeItem(draftPrefix + id);
    return true;
  } catch {
    return false;
  }
}
