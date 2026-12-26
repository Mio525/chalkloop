import { useState, useRef, useLayoutEffect } from "react";
import { ArrowLeft, ArrowRight, Check as Tick } from "lucide-react";
import { explanationLimit, type Lesson, type Check, type Plan } from "./lesson";
import { createPlan, letters, type Topic } from "./topics";
import { encode, frames } from "./pack";
import { newId } from "./library";
import { draftPrefix, type PlanDraft } from "./planDraft";
function empty(): Check {
  return { question: "", options: ["", "", "", ""], key: -1 };
}
export function PlanBuilder({
  draft,
  source,
  lessons,
  cancel,
  save,
}: {
  draft?: PlanDraft;
  source?: Topic;
  lessons: Lesson[];
  cancel: () => void;
  save: (l: Lesson, id: string) => void;
}) {
  const [id] = useState(() => draft?.id ?? newId());
  const [changed, markChanged] = useState(!!draft);
  const [stored, setStored] = useState(false);
  const [page, go] = useState(draft?.page ?? 0),
    [title, name] = useState(draft?.title ?? source?.name ?? ""),
    [error, warn] = useState("");
  const [data, edit] = useState<Plan>(
    () =>
      draft?.data ??
      (source
        ? {
            checks: source.checks,
            prompts: source.ideas.map((x) => x[1]),
            why: source.why,
            secondWhy: source.secondWhy,
          }
        : {
            checks: [empty(), empty()],
            prompts: ["", "", "", ""],
            why: "",
            secondWhy: "",
          }),
  );
  // Keep the question drawing and its later reveal separate. A teacher may
  // change just the hint without wanting the worked answer visible up front.
  const [snapshot, keep] = useState<Lesson | undefined>(() => {
    if (draft) return draft.board;
    if (!source?.drawing.length) return;
    return {
      title: source.name,
      steps: [
        { name: "Board", note: "", marks: source.drawing },
        { name: "Reveal", note: "", marks: source.reveal },
      ],
    };
  });
  const [board, pick] = useState(snapshot);
  useLayoutEffect(() => {
    if (!changed) return;
    const state: PlanDraft = { id, page, title, data, board };
    try {
      sessionStorage.setItem(draftPrefix + id, JSON.stringify(state));
      setStored(true);
    } catch {
      setStored(false);
    }
  }, [changed, id, page, title, data, board]);
  const leave = () => {
    if (
      changed &&
      !stored &&
      !window.confirm(
        "Your latest changes could not be saved. Leave this draft anyway?",
      )
    )
      return;
    cancel();
  };
  const q = data.checks[Math.min(page, 1)];
  const top = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    top.current?.focus({ preventScroll: true });
    top.current?.closest("dialog")?.scrollTo(0, 0);
  }, [page]);
  const change = (patch: Partial<Check>) => {
    const checks: [Check, Check] = [...data.checks];
    // An inherited drawing can contain the old numbers or answer key.
    if (page === 0 && snapshot?.steps.length === 2) {
      if (board === snapshot) pick(undefined);
      keep(undefined);
    }
    checks[page] = { ...q, ...patch };
    edit({ ...data, checks });
    warn("");
  };
  const possible = lessons.filter(
    (l) => !l.triangle && l.steps[0].marks.length,
  );
  // A saved snapshot remains usable if another tab edits or removes the drawing.
  if (snapshot) possible.unshift(snapshot);
  const prompts = data.prompts.map(
    (v, i) =>
      v.trim() ||
      (i === data.checks[0].key
        ? "Explain why this answer works. Can you show it another way?"
        : "How did you get " +
          data.checks[0].options[i] +
          "? Which part of your reasoning could you check?"),
  );
  const make = () =>
    createPlan(
      title.trim(),
      { ...data, prompts },
      board?.steps[0].marks,
      board?.steps[1]?.marks,
    );
  const sourceSize = () => {
    try {
      const n = frames(encode(make())).length;
      return n
        ? n + " QR codes · any " + (n - 1) + " can restore it"
        : "Use a lesson file for this drawing";
    } catch {
      return "Choose a smaller drawing.";
    }
  };
  return (
    <form
      className="plan-form"
      onChangeCapture={() => markChanged(true)}
      onSubmit={(e) => {
        e.preventDefault();
        warn("");
        if (page < 2) {
          if (
            !title.trim() ||
            !q.question.trim() ||
            !q.options.every((v) => v.trim()) ||
            !(page ? data.secondWhy : data.why).trim()
          ) {
            warn("Fill in the question, answers, title and explanation.");
            return;
          }
          if (new Set(q.options.map((v) => v.trim())).size !== 4) {
            warn("Use four different answers.");
            return;
          }
          if (q.key < 0) {
            warn("Select a circle to mark the correct answer.");
            return;
          }
          if (
            page === 1 &&
            q.question.trim() === data.checks[0].question.trim()
          ) {
            warn("Use a different question for the second round.");
            return;
          }
          go(page + 1);
          return;
        }
        try {
          const plan = make();
          encode(plan);
          save(plan, id);
        } catch {
          warn("Choose a smaller sketch and check your answers.");
        }
      }}
    >
      <h2 id="class-title" ref={top} tabIndex={-1}>
        {["First question", "Second question", "Teaching prompts"][page]}
      </h2>
      <div className="draft-actions">
        <small role="status">
          {!changed
            ? "Drafts stay in this tab"
            : stored
              ? "Draft saved in this tab"
              : "Can't save draft. Keep this page open."}
        </small>
        {changed && stored && (
          <button type="button" onClick={leave}>
            Finish later
          </button>
        )}
      </div>
      <div
        className="plan-track"
        role="progressbar"
        aria-label="Create a check"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={page + 1}
      >
        {[0, 1, 2].map((i) => (
          <i className={i <= page ? "filled" : ""} key={i} />
        ))}
      </div>
      {page < 2 ? (
        <div key={page}>
          {page === 0 ? (
            <label>
              Topic name
              <input
                autoComplete="off"
                required
                value={title}
                maxLength={50}
                onChange={(e) => name(e.target.value)}
                placeholder="e.g. Speed and distance"
              />
            </label>
          ) : (
            <small>
              Ask about the same idea in a new situation. The second question
              stays out of the mini-lesson.
            </small>
          )}
          <label>
            Question {page + 1}
            <input
              required
              maxLength={105}
              value={q.question}
              onChange={(e) => change({ question: e.target.value })}
            />
          </label>
          <fieldset>
            <legend>Fill four choices. Select the correct one.</legend>
            {q.options.map((x, i) => (
              <div className="plan-option" key={i}>
                <label>
                  <input
                    type="radio"
                    name="answer"
                    aria-label={letters[i] + " is correct"}
                    checked={q.key === i}
                    onChange={() => change({ key: i })}
                  />
                  {letters[i]}
                </label>
                <input
                  aria-label={"Answer " + letters[i]}
                  required
                  value={x}
                  maxLength={22}
                  autoComplete="off"
                  onChange={(e) =>
                    change({
                      options: q.options.map((v, k) =>
                        k === i ? e.target.value : v,
                      ),
                    })
                  }
                />
              </div>
            ))}
          </fieldset>
          <label>
            Explain the answer
            <textarea
              required
              rows={2}
              maxLength={explanationLimit}
              value={page ? data.secondWhy : data.why}
              onChange={(e) =>
                edit({ ...data, [page ? "secondWhy" : "why"]: e.target.value })
              }
            />
          </label>
        </div>
      ) : (
        <div>
          <p>
            What would you ask someone who chose each answer? Leave a prompt
            blank to use the suggestion.
          </p>
          {data.checks[0].options.map((option, i) => (
            <label key={i}>
              {letters[i]} · {option}
              {i === data.checks[0].key ? " · Correct" : ""}
              <input
                aria-label={"Prompt for " + letters[i]}
                value={data.prompts[i]}
                maxLength={160}
                placeholder={prompts[i]}
                onChange={(e) =>
                  edit({
                    ...data,
                    prompts: data.prompts.map((v, k) =>
                      k === i ? e.target.value : v,
                    ),
                  })
                }
              />
            </label>
          ))}
          <label>
            Mini-lesson board
            <select
              value={
                board
                  ? possible.findIndex((l) => l.steps[0] === board.steps[0])
                  : -1
              }
              onChange={(e) => {
                const l = possible[+e.target.value];
                pick(
                  l && l !== snapshot
                    ? { title: l.title, steps: [l.steps[0]] }
                    : l,
                );
              }}
            >
              <option value={-1}>Show the four choices</option>
              {possible.map((l, i) => (
                <option key={i} value={i}>
                  {l === snapshot ? "Saved drawing" : "First drawing"} ·{" "}
                  {l.title}
                </option>
              ))}
            </select>
          </label>
          <small>
            {sourceSize()}. Share the check with another teacher from Library.
            It includes both answer keys. Leave out names.
          </small>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="class-actions end">
        <button
          type="button"
          onClick={() => {
            warn("");
            if (page) go(page - 1);
            else leave();
          }}
        >
          <ArrowLeft />
          {page ? "Back" : changed && stored ? "All lessons" : "Cancel"}
        </button>
        <button className="dark" type="submit">
          {page === 2 ? (
            <>
              <Tick /> Save check
            </>
          ) : (
            <>
              Continue <ArrowRight />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
