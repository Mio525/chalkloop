import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  ArrowRight,
  ArrowLeft,
  Printer,
  Camera,
  Download,
  PenLine,
  Play,
  UsersRound,
  Plus,
} from "lucide-react";
import { blank, uncertain } from "./slips";
import {
  emptyRows,
  followUp,
  letters,
  summarize,
  topics,
  collect,
} from "./topics";
import { PrintBatch, Slip, sampleMarks, samplePhoto, readPhoto } from "./Slip";
import type { Lesson } from "./lesson";
import { Ink } from "./Ink";
import "./classroom.css";
import { freshClass, type Session } from "./classSession";
import { Home } from "./Home";
import { Support } from "./Support";
import { PlanBuilder } from "./PlanBuilder";
import { customTopic } from "./topics";
const total = (values: number[]) => values.reduce((n, x) => n + x, 0);
export function Classroom({
  initialHome,
  session: s,
  set,
  lessons,
  savePlan,
  protectedTab,
  open,
}: {
  initialHome: boolean;
  session: Session;
  set: Dispatch<SetStateAction<Session>>;
  open: (lesson: Lesson) => void;
  lessons: Lesson[];
  savePlan: (l: Lesson) => void;
  protectedTab: boolean;
}) {
  const change = (partial: Partial<Session>) =>
    set((prev) => ({ ...prev, ...partial }));
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [pic, photo] = useState(""),
    [message, report] = useState("");
  const head = useRef<HTMLHeadingElement>(null),
    files = useRef<HTMLInputElement>(null),
    samples = useRef<HTMLDivElement>(null);
  const [expanded, enlarge] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(
    () => () => {
      if (pic) URL.revokeObjectURL(pic);
    },
    [pic],
  );
  useLayoutEffect(() => {
    const el = head.current;
    el?.focus({ preventScroll: true });
    el?.closest("dialog")?.scrollTo(0, 0);
  }, [s.stage, s.round, s.group]);
  const [home, setHome] = useState(initialHome && s.stage === "start");
  const [editing, compose] = useState<"new" | "adapt">();
  const plans = lessons.filter((l) => l.plan && !l.reply);
  const index = s.plan
    ? plans.findIndex((l) => JSON.stringify(l) === JSON.stringify(s.plan))
    : -1;
  const t = s.plan ? customTopic(s.plan) : topics[s.topic],
    r = s.round,
    q = t.checks[r],
    rows = s.groups.flat(),
    group = s.groups[s.group];
  const {
    first,
    last,
    focus,
    matched,
    before,
    after,
    improved,
    slipped,
    unpaired,
  } = summarize(t, rows);
  const counts = r ? last : first;
  const choice = s.choice < 0 ? focus[0] : s.choice;
  const lesson = followUp(t, choice);
  const clear = () => {
    photo("");
    enlarge(false);
    report("");
    warn("");
  };
  const reset = () => {
    if (
      !s.demo &&
      rows.some((pair) => pair.some((x) => x >= 0)) &&
      !confirm("Clear these responses and start again?")
    )
      return;
    clear();
    set({ ...freshClass(), topic: s.topic, plan: s.plan });
  };
  const update = (answers: number[]) => {
    const groups = s.groups.map((group, j) =>
      j === s.group
        ? group.map((a, i) => a.map((v, k) => (k === r ? answers[i] : v)))
        : group,
    );
    change({ groups, choice: r ? s.choice : -1 });
  };
  const groupValues = group.map((pair) => pair[r]);
  const enter = (id: number, value: number) =>
    update(groupValues.map((a, i) => (i === id ? value : a)));
  const scan = async (demo: boolean, file?: File) => {
    wait(true);
    clear();
    try {
      const input =
        file ?? (await samplePhoto(samples.current!.querySelectorAll("svg")));
      const readings = await readPhoto(input);
      if (!alive.current) return;
      if (!readings.length) throw Error();
      const seen = new Set(readings.map((x) => x.id));
      const values = collect(readings, r);
      const mismatch =
        !demo &&
        r === 1 &&
        readings.some(
          ({ id, marks }) =>
            group[id][0] >= 0 && marks[0] >= 0 && marks[0] !== group[id][0],
        );
      if (mismatch) {
        warn(
          "A first answer differs from this group. Check the slip numbers and group before pairing. Enter any corrected answers by hand.",
        );
        return;
      }
      update(values.map((v, i) => (seen.has(i) ? v : groupValues[i])));
      photo(URL.createObjectURL(input));
      report(seen.size + " of 6 slips found. Check the marked circles below.");
      change({ stage: "review", demo });
    } catch {
      if (alive.current)
        warn(
          "No readable slips. Keep all four edges in view, avoid shadows, or enter the answers by hand.",
        );
    } finally {
      if (alive.current) wait(false);
    }
  };
  const step = (stage: string, round = r) => {
    clear();
    change({ stage, round, group: 0 });
  };
  const print = (
    <button className="outline" onClick={() => window.print()}>
      <Printer /> Print 6 slips
    </button>
  );
  const snap = (
    <button
      className="dark"
      disabled={busy}
      onClick={() => (s.demo ? scan(true) : files.current?.click())}
    >
      <Camera />
      {busy ? "Reading…" : s.demo ? "Read sample photo" : "Open slip photo"}
    </button>
  );
  const name =
    s.stage === "support"
      ? "Feedback cards"
      : s.stage === "start"
        ? "One phone for the class"
        : s.stage === "review"
          ? "Check the marks"
          : s.stage === "teach"
            ? "Where to focus"
            : s.stage === "result"
              ? "What changed?"
              : r
                ? "Ask a new question"
                : "Ask the first question";
  const stats = (values: number[], key: number, opts: string[]) => (
    <div className="distribution">
      {values.map((n, i) => (
        <div key={i}>
          <span>
            {letters[i]} · {opts[i]}
          </span>
          <div>
            <div
              style={{ width: (n / (total(values) || 1)) * 100 + "%" }}
              className={key === i ? "correct" : ""}
            />
          </div>
          <b>{n}</b>
        </div>
      ))}
    </div>
  );
  const summary = [
    s.demo
      ? "SIMULATED EXAMPLE · no student results"
      : "Local class check · teacher-reviewed entries",
    t.name,
    ...t.checks.flatMap((q, i) => [
      q.question,
      ...q.options.map(
        (o, j) =>
          letters[j] +
          "  " +
          o +
          " — " +
          [first, last][i][j] +
          " responses" +
          (q.key === j ? " (correct)" : ""),
      ),
    ]),
    "Discussion prompt — " + t.ideas[choice][1],
    "Matched slips — " + matched,
    "First correct — " + before,
    "Second correct — " + after,
    "Changed to correct — " + improved,
    "Changed to incorrect — " + slipped,
    "Unpaired — " + unpaired,
    "Blank and unclear answers omitted. Each pair uses the same group and slip number. Different questions, no causal inference. No names or photos included.",
  ].join("\n");
  if (home) return <Home topic={t} back={() => setHome(false)} />;
  if (editing)
    return (
      <section className="classroom">
        <PlanBuilder
          source={editing === "adapt" ? t : undefined}
          lessons={lessons}
          cancel={() => compose(undefined)}
          save={(l) => {
            clear();
            compose(undefined);
            savePlan(l);
          }}
        />
      </section>
    );
  return (
    <section className="classroom">
      {s.stage !== "support" && <PrintBatch topic={t} />}
      <div hidden ref={samples}>
        {group.map((_, i) => (
          <Slip key={i} id={i} marks={sampleMarks(t, r, i)} />
        ))}
      </div>
      <input
        type="file"
        accept="image/*"
        hidden
        ref={files}
        aria-label="Slip photo"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void scan(false, file);
        }}
      />
      <div className="class-top">
        <UsersRound /> Class check {s.demo && <strong>Simulated</strong>}
      </div>
      <h2 id="class-title" tabIndex={-1} ref={head}>
        {name}
      </h2>
      {s.stage !== "start" && (
        <div className="class-sub">
          {t.name} · {s.demo ? "Sample slips only" : "On this device"}
          <button disabled={busy} onClick={reset}>
            {s.demo ? "Exit demo" : "Start over"}
          </button>
        </div>
      )}
      {s.stage === "start" && (
        <div className="class-split">
          <div>
            <p>
              Give each learner a slip. Photograph up to six at once, teach the
              most common mistake, then check again. Students need only a
              pencil.
            </p>
            <label>
              Choose a topic
              <select
                value={s.plan ? "plan-" + index : s.topic}
                disabled={busy}
                onChange={(e) => {
                  const v = e.target.value;
                  change(
                    v.startsWith("plan-")
                      ? { plan: plans[+v.slice(5)] }
                      : { topic: +v, plan: undefined },
                  );
                }}
              >
                {topics.map((t, i) => (
                  <option key={i} value={i}>
                    {t.name}
                  </option>
                ))}
                {s.plan && index < 0 && (
                  <option value="plan--1">{s.plan.title}</option>
                )}
                {plans.map((l, i) => (
                  <option value={"plan-" + i} key={i}>
                    {l.title} · My check {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <div className="plan-links">
              <button disabled={busy} onClick={() => compose("new")}>
                <Plus /> Create a check
              </button>
              <button disabled={busy} onClick={() => compose("adapt")}>
                Adapt
              </button>
              {s.plan && (
                <button disabled={busy} onClick={() => open(s.plan!)}>
                  View lesson
                </button>
              )}
            </div>
            <button
              className="dark full"
              disabled={busy}
              onClick={() => step("question")}
            >
              Start class check <ArrowRight />
            </button>
            <button
              className="outline full"
              disabled={busy}
              onClick={() => scan(true)}
            >
              <Play />
              {busy ? "Reading…" : "Try six sample slips"}
            </button>
            <small>
              The sample uses computer-generated marks. No student data.
            </small>
          </div>
          <div className="slip-hero">
            <div>
              <Slip id={2} marks={[1]} />
            </div>
            <b>Two questions per slip</b>
            <span>Keep the same slip for both.</span>
            <button
              className="home-link"
              disabled={busy}
              onClick={() => setHome(true)}
            >
              Take-home lesson <ArrowRight />
            </button>
          </div>
        </div>
      )}
      {s.stage === "question" && (
        <>
          <div
            className={
              "class-board" +
              (q.options.some((o) => o.length > 4) ? " word-options" : "")
            }
          >
            <span>
              Question {r + 1} · Fill one circle on row {r + 1}
            </span>
            <h3>{q.question}</h3>
            <div>
              {q.options.map((o, i) => (
                <span key={i}>
                  <b>{letters[i]}</b>
                  {o}
                </span>
              ))}
            </div>
          </div>
          <p>
            {s.demo
              ? "Read the second set of simulated marks to compare both rounds."
              : r
                ? "Use the same slip numbers and groups as before. Fill row 2, then photograph each group again."
                : "Read the question aloud. Print one set per group of six or use numbered scraps and enter the letters by hand."}
          </p>
          <div className="class-actions">
            {snap}
            {!s.demo && (
              <>
                {print}
                <button onClick={() => step("review")}>
                  <PenLine /> Enter by hand
                </button>
              </>
            )}
          </div>
          {r === 1 && (
            <button className="quiet" onClick={() => step("teach", 0)}>
              <ArrowLeft /> Back to explanation
            </button>
          )}
        </>
      )}
      {s.stage === "review" && (
        <>
          <div className="class-recap">
            <b>Row {r + 1}</b> · {q.question}
            <div>
              {q.options.map((v, i) => (
                <span key={i}>
                  {letters[i]} · {v}
                </span>
              ))}
            </div>
          </div>
          {!s.demo && (
            <div className="class-tools">
              <select
                aria-label="Group"
                disabled={busy}
                value={s.group}
                onChange={(e) => {
                  clear();
                  change({ group: +e.target.value });
                }}
              >
                {s.groups.map((_, i) => (
                  <option value={i} key={i}>
                    Group {i + 1}
                  </option>
                ))}
              </select>
              {!r && s.groups.length < 6 && (
                <button
                  disabled={busy}
                  onClick={() => {
                    clear();
                    change({
                      groups: [...s.groups, emptyRows()],
                      group: s.groups.length,
                    });
                  }}
                >
                  <Plus /> Group
                </button>
              )}
              {snap}
            </div>
          )}
          <div className="class-split review">
            <div>
              {pic ? (
                <button
                  className={"inspect" + (expanded ? " enlarged" : "")}
                  aria-label={
                    expanded ? "Shrink slip photo" : "Enlarge slip photo"
                  }
                  aria-expanded={expanded}
                  onClick={() => enlarge(!expanded)}
                >
                  <img alt="Slip photo for checking the marks" src={pic} />
                </button>
              ) : (
                <p>
                  Use one group per set of six. Enter the letter next to each
                  slip number. Leave missing answers blank.
                </p>
              )}
              <small role="status">
                {message} Tap a letter to correct it. Tap again to clear it.
                Unclear or blank marks are excluded.
              </small>
            </div>
            <div>
              {groupValues.map((value, i) => (
                <div
                  className="class-entry"
                  key={i}
                  role="group"
                  aria-label={"Slip " + (i + 1)}
                >
                  <span>
                    {i + 1}
                    {value === uncertain ? " ?" : value === blank ? " –" : ""}
                  </span>
                  {q.options.map((_, j) => (
                    <button
                      key={j}
                      disabled={busy}
                      aria-label={"Slip " + (i + 1) + ", " + letters[j]}
                      aria-pressed={value === j}
                      onClick={() => enter(i, value === j ? blank : j)}
                    >
                      {letters[j]}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="class-actions end">
            <button disabled={busy} onClick={() => step("question")}>
              <ArrowLeft /> Question
            </button>
            <button
              className="dark"
              disabled={!total(counts) || busy}
              onClick={() => step(r ? "result" : "teach")}
            >
              Review {total(counts)}{" "}
              {total(counts) === 1 ? "answer" : "answers"}
              <ArrowRight />
            </button>
          </div>
          {!s.demo && (
            <small>
              Check every group before continuing. A new photo replaces detected
              rows in the selected group. A question mark means the reader was
              unsure.
            </small>
          )}
        </>
      )}
      {s.stage === "teach" && (
        <>
          <div className="class-split teach">
            <div>
              <h3>
                {first[q.key]} of {total(first)} correct
              </h3>
              {stats(first, q.key, q.options)}
              <p>
                Correct answer · {letters[q.key]} · {q.options[q.key]}
              </p>
              <label>
                {s.choice >= 0 && !focus.includes(choice)
                  ? "Discussion topic"
                  : focus.length > 1
                    ? "Tie · Choose what to discuss"
                    : focus[0] === q.key
                      ? "Extension"
                      : "Most common wrong answer"}
                <select
                  value={choice}
                  onChange={(e) => change({ choice: +e.target.value })}
                >
                  {t.ideas.map(([title], i) => (
                    <option key={i} value={i}>
                      {q.options[i]} · {title}
                    </option>
                  ))}
                </select>
              </label>
              <small>
                Ask what led to the answer. A choice alone cannot tell you why.
              </small>
            </div>
            <div>
              <p>
                <b>{t.ideas[choice][1]}</b>
              </p>
              <div className="mini-board">
                <svg viewBox="0 0 1000 510" aria-hidden="true">
                  {t.drawing.map((m, i) => (
                    <Ink key={i} m={m} />
                  ))}
                </svg>
              </div>
              <p>{t.why}</p>
            </div>
          </div>
          <div className="class-actions end">
            <button onClick={() => step("review")}>
              <ArrowLeft /> Marks
            </button>
            <button className="outline" onClick={() => open(lesson)}>
              <Play /> Open mini-lesson
            </button>
            <button className="dark" onClick={() => step("question", 1)}>
              Check again <ArrowRight />
            </button>
          </div>
        </>
      )}
      {s.stage === "result" && (
        <>
          <div className="class-split">
            <div>
              <h3>
                {matched
                  ? before + " → " + after + " correct"
                  : "No matching slips"}
              </h3>
              <p>
                Out of {matched} slips with both answers. {unpaired} unpaired.
              </p>
              <div className="moves">
                {[
                  ["Changed to correct", improved],
                  ["Changed to incorrect", slipped],
                  ["Correct on both", before - slipped],
                  ["Incorrect on both", matched - before - improved],
                ].map(([k, n]) => (
                  <div key={k}>
                    <span>{k}</span>
                    <b>{n}</b>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3>Second question</h3>
              {stats(last, q.key, q.options)}
              <p>
                Correct answer · {letters[q.key]} · {q.options[q.key]}
              </p>
              <p className="exit-why">{t.secondWhy}</p>
              <small>
                {s.demo ? "These are simulated responses. " : ""}Bars count all
                valid second answers. Only matching slips enter the comparison.
                Different questions and chance can affect the change.
              </small>
            </div>
          </div>
          <div className="class-actions end">
            <button onClick={() => step("review")}>
              <ArrowLeft /> Marks
            </button>
            <a
              className="outline"
              download={
                s.demo ? "Chalkloop-simulation.txt" : "Chalkloop-group.txt"
              }
              href={
                "data:text/plain;charset=utf-8," + encodeURIComponent(summary)
              }
            >
              <Download /> Save summary
            </a>
            <button className="dark" onClick={() => step("support")}>
              Feedback cards <ArrowRight />
            </button>
            <button className="outline" onClick={() => setHome(true)}>
              Take-home lesson
            </button>
            <button onClick={reset}>
              {s.demo ? "Start a real session" : "Finish and clear"}
            </button>
          </div>
        </>
      )}
      {s.stage === "support" && (
        <Support
          t={t}
          groups={s.groups}
          demo={s.demo}
          back={() => step("result")}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {!s.demo && (
        <small className="class-foot">
          {protectedTab
            ? "Reload keeps this session in this tab. Clear it before sharing the device."
            : "Storage is unavailable. Reloading will lose these answers."}{" "}
          Photos stay on this device. Keep faces out of photos.
        </small>
      )}
    </section>
  );
}
