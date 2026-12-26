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
  BookOpen,
  Plus,
  ChevronRight,
  Presentation,
  CheckCircle2,
  Trash2,
  ScanSearch,
} from "lucide-react";
import { blank, uncertain } from "./slips";
import {
  emptyRows,
  followUp,
  letters,
  summarize,
  topics,
  collect,
  helpMarks,
  followUps,
} from "./topics";
import { PrintBatch, Slip, sampleMarks, samplePhoto, scanPhoto } from "./Slip";
import { InspectSlip, type Scan } from "./InspectSlip";
import type { Lesson } from "./lesson";
import { Ink } from "./Ink";
import "./classroom.css";
import "./school.css";
import { Brand, SampleArt, LessonIcon, Requests } from "./ClassArt";
import { freshClass, type Session } from "./classSession";
import { Home } from "./Home";
import { Support } from "./Support";
import { PlanBuilder } from "./PlanBuilder";
import {
  readDrafts,
  draftName,
  forgetDraft,
  type PlanDraft,
} from "./planDraft";
import { customTopic } from "./topics";
import { TileLesson } from "./TileLesson";
const total = (values: number[]) => values.reduce((n, x) => n + x, 0);
export function Classroom({
  initialHome,
  board,
  ready,
  session: s,
  set,
  lessons,
  savePlan,
  librarySaved,
  protectedTab,
  open,
}: {
  initialHome: boolean;
  board: () => void;
  ready: boolean;
  session: Session;
  set: Dispatch<SetStateAction<Session>>;
  open: (lesson: Lesson) => void;
  lessons: Lesson[];
  savePlan: (l: Lesson, id: string, refresh: () => void) => void;
  librarySaved: boolean;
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
  const [tiles, showTiles] = useState(() => location.hash === "#tiles");
  const tilesButton = useRef<HTMLButtonElement>(null);
  const returning = useRef(false);
  useLayoutEffect(() => {
    if (!tiles && returning.current) {
      returning.current = false;
      (tilesButton.current ?? head.current)?.focus();
    }
  }, [tiles]);
  const [photoScan, setScan] = useState<Scan>();
  const [inspecting, inspect] = useState(false);
  const inspectionButton = useRef<HTMLButtonElement>(null);
  const returnToScan = useRef(false);
  useLayoutEffect(() => {
    if (!inspecting && returnToScan.current) {
      returnToScan.current = false;
      inspectionButton.current?.focus();
    }
  }, [inspecting]);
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
  const [home, setHome] = useState(initialHome && s.stage === "start");
  const [detail, showDetail] = useState(
    initialHome || !!s.plan || s.stage !== "start",
  );
  const [editing, compose] = useState<"new" | "adapt" | PlanDraft>();
  const [drafts, setDrafts] = useState(readDrafts);
  useLayoutEffect(() => {
    const el = head.current;
    el?.focus({ preventScroll: true });
    el?.closest("dialog")?.scrollTo(0, 0);
  }, [s.stage, s.round, s.group, home, editing, detail]);
  const plans = lessons.filter((l) => l.plan && !l.reply);
  const phase =
    s.stage === "result" || s.stage === "support"
      ? 3
      : s.round
        ? 2
        : s.stage === "teach"
          ? 1
          : 0;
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
  const help = followUps(t, s.groups);
  const counts = r ? last : first;
  const choice = s.choice < 0 ? focus[0] : s.choice;
  const lesson = followUp(t, choice);
  const clear = () => {
    setScan(undefined);
    inspect(false);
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
  const update = (answers: number[], requests?: number[]) => {
    const groups = s.groups.map((group, j) =>
      j === s.group
        ? group.map((a, i) => {
            const pair = [...a];
            pair[r] = answers[i];
            if (requests) pair[2] = requests[i];
            return pair;
          })
        : group,
    );
    // A corrected mark can change the conversation. Reopen only that request.
    const discussed = s.discussed.filter((id) => {
      const i = id % 6;
      return (
        Math.floor(id / 6) !== s.group ||
        groups[s.group][i].every((mark, k) => mark === group[i][k])
      );
    });
    change({ groups, discussed, choice: r ? s.choice : -1 });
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
      const scanResult = await scanPhoto(input);
      const { readings } = scanResult;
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
      update(
        values.map((v, i) => (seen.has(i) ? v : groupValues[i])),
        r ? helpMarks(readings, group) : undefined,
      );
      photo(URL.createObjectURL(input));
      setScan(scanResult);
      const missed = group.flatMap((_, i) => (seen.has(i) ? [] : [i + 1]));
      const duplicates = Array.from(seen).filter(
        (id) => readings.filter((x) => x.id === id).length > 1,
      );
      report(
        missed.length
          ? "Couldn’t read slip numbers " +
              missed.join(", ") +
              ". Their entries are unchanged. Check them by hand."
          : duplicates.length
            ? "Repeated slip numbers. Check the paper."
            : "All six slips found.",
      );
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
        ? "Class check"
        : s.stage === "review"
          ? "Check the marks"
          : s.stage === "teach"
            ? "Class discussion"
            : s.stage === "result"
              ? "Who asked for help?"
              : r
                ? "Second question"
                : "First question";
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
    "Help requests — " + help.asked.length,
    "Help requests after a correct second answer — " + help.correct,
    "Unclear help marks — " + help.unclear,
    "Requests marked discussed by teacher — " + s.discussed.length,
    "Requests still open — " + (help.asked.length - s.discussed.length),
    "Matched slips — " + matched,
    "First correct — " + before,
    "Second correct — " + after,
    "Changed to correct — " + improved,
    "Changed to incorrect — " + slipped,
    "Unpaired — " + unpaired,
    "Blank and unclear answers omitted. Each pair uses the same group and slip number. Different questions, no causal inference. No names or photos included.",
  ].join("\n");
  if (tiles)
    return (
      <TileLesson
        inClass={s.stage === "teach"}
        close={() => {
          if (location.hash === "#tiles")
            history.replaceState(null, "", "#class");
          returning.current = true;
          showTiles(false);
        }}
      />
    );
  if (home) return <Home topic={t} back={() => setHome(false)} />;
  if (inspecting && photoScan && s.stage === "review")
    return (
      <InspectSlip
        scan={photoScan}
        round={r}
        question={q}
        group={group}
        number={s.group + 1}
        demo={s.demo}
        close={() => {
          returnToScan.current = true;
          inspect(false);
        }}
        correct={(i, mark, request) =>
          update(
            groupValues.map((a, k) => (i === k ? mark : a)),
            r
              ? group.map((a, k) => (i === k ? request : (a[2] ?? blank)))
              : undefined,
          )
        }
      />
    );
  if (editing)
    return (
      <section className="classroom">
        <PlanBuilder
          draft={typeof editing === "object" ? editing : undefined}
          source={editing === "adapt" ? t : undefined}
          lessons={lessons}
          cancel={() => {
            setDrafts(readDrafts());
            compose(undefined);
            showDetail(false);
          }}
          save={(l, id) => {
            clear();
            compose(undefined);
            showDetail(true);
            savePlan(l, id, () => setDrafts(readDrafts()));
          }}
        />
      </section>
    );
  return (
    <section className={"classroom step-" + s.stage}>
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
        {s.stage === "start" && detail ? (
          <button
            className="backlink"
            onClick={() => {
              setDrafts(readDrafts());
              showDetail(false);
            }}
          >
            <ArrowLeft />
            All lessons
          </button>
        ) : (
          <span className="wordmark">
            <Brand />
            Chalkloop
          </span>
        )}
        {s.stage === "start" ? (
          <div className="top-right">
            {ready && (
              <span className="offline-tag">
                <CheckCircle2 />
                Offline ready
              </span>
            )}
            <button className="board-link" onClick={board}>
              <Presentation />
              Whiteboard
            </button>
          </div>
        ) : (
          <button className="end-flow" disabled={busy} onClick={reset}>
            {s.demo ? "Exit demo" : "Start over"}
          </button>
        )}
      </div>
      {s.stage !== "start" && (
        <>
          <div className="class-sub">
            <span>
              {s.demo && <strong>Simulated</strong>} {t.name}
            </span>
            <span className="progress-label">Step {phase + 1} of 4</span>
          </div>
          <div className="progress-line" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={i <= phase ? "done" : ""} />
            ))}
          </div>
          <h2 id="class-title" tabIndex={-1} ref={head}>
            {name}
          </h2>
        </>
      )}
      {s.stage === "start" && !detail && (
        <>
          <div className="welcome">
            <div>
              <h2 id="class-title" tabIndex={-1} ref={head}>
                Check a whole class
                <br />
                with one phone.
              </h2>
              <p>
                Scan paper answers and see who wants help, even when they get it
                right.
              </p>
              <button
                onClick={() => {
                  clear();
                  set({ ...freshClass(), stage: "question", demo: true });
                }}
              >
                <Play fill="currentColor" />
                Try a sample class
              </button>
            </div>
            <SampleArt />
          </div>
          <div className="lesson-heading">
            <h3>Lessons</h3>
            <button onClick={() => compose("new")}>
              <Plus />
              New lesson
            </button>
          </div>
          <div className="lesson-list">
            {drafts.map((d) => (
              <div className="draft-row" key={d.id}>
                <button className="lesson-link" onClick={() => compose(d)}>
                  <PenLine />
                  <span>
                    <b>{draftName(d)}</b>
                    <span>Resume draft · Step {d.page + 1} of 3</span>
                  </span>
                </button>
                <button
                  aria-label={"Discard draft " + draftName(d)}
                  onClick={() => {
                    if (
                      !confirm(
                        "Discard this unfinished lesson? This cannot be undone.",
                      )
                    )
                      return;
                    if (!forgetDraft(d.id)) {
                      warn("Could not discard this draft.");
                      return;
                    }
                    setDrafts(readDrafts());
                    head.current?.focus();
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
            {[
              ...plans.map((plan) => ({
                topic: customTopic(plan),
                plan,
                i: -1,
              })),
              ...topics.map((topic, i) => ({ topic, plan: undefined, i })),
            ].map(({ topic, plan, i }, j) => (
              <button
                key={j}
                className="lesson-link"
                onClick={() => {
                  change({ topic: Math.max(i, 0), plan });
                  showDetail(true);
                }}
              >
                <LessonIcon i={i} />
                <span>
                  <b>{topic.name}</b>
                  <span>
                    {[
                      "Find a missing side",
                      "Add two fractions",
                      "Calculate a sale price",
                    ][i] || topic.checks[0].question}
                  </span>
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
          <div className="mobile-status" role="status">
            {ready ? (
              <>
                <CheckCircle2 /> Offline ready
              </>
            ) : (
              "Preparing offline access…"
            )}
          </div>
        </>
      )}
      {s.stage === "start" && detail && (
        <div className="lesson-detail">
          {s.plan && !librarySaved && (
            <p role="alert">
              The library could not save this lesson. Choose View lesson → Share
              → Save file before leaving.
            </p>
          )}
          <div className="lesson-name">
            <LessonIcon i={s.plan ? -1 : s.topic} />
            <h2 id="class-title" tabIndex={-1} ref={head}>
              {t.name}
            </h2>
          </div>
          <div className="setup-grid">
            <div className="questions">
              <div>
                <h3>Questions</h3>
                <button onClick={() => compose("adapt")}>
                  <PenLine />
                  Adapt
                </button>
              </div>
              {t.checks.map((q, i) => (
                <div className="question-preview" key={i}>
                  <span>{i + 1}</span>
                  <div>
                    {q.question}
                    <div>
                      {q.options.map((a, j) => (
                        <span key={j}>
                          <b>{letters[j]}</b> {a}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="setup-actions">
              <h3>Teach in class</h3>
              <p>
                Give each student a slip. Print a set to scan or use scrap paper
                and enter answers by hand.
              </p>
              <button className="dark full" onClick={() => step("question")}>
                Start class check <ArrowRight />
              </button>
              {print}
              <button className="home-link" onClick={() => setHome(true)}>
                <BookOpen />
                Take-home lesson
              </button>
              {s.plan && (
                <button onClick={() => open(s.plan!)}>View lesson</button>
              )}
              <button
                className="demo-link"
                disabled={busy}
                onClick={() => scan(true)}
              >
                <Play />
                {busy ? "Reading…" : "Try six sample slips"}
              </button>
            </div>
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
            <span>Fill one circle on row {r + 1}</span>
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
              ? r
                ? "Check the second row. Students can fill H to ask for help."
                : "Six students have filled in the first row. Read their sample photo to check the answers."
              : r
                ? "Keep the same groups. Fill row 2. Anyone who wants help can fill H. Photograph each group again."
                : "Read the question aloud. Use one set per group of six. On scraps, write a slip number and an answer letter."}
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
              <div className="scan-info">
                <small role="status">
                  {message} Tap a mark to change it.{" "}
                  {r === 1
                    ? "Check H for help requests."
                    : "Blank or unclear marks stay out of the count."}
                </small>
                {photoScan && (
                  <button
                    ref={inspectionButton}
                    className="inspect-each"
                    onClick={() => inspect(true)}
                  >
                    <ScanSearch />
                    Inspect slips
                  </button>
                )}
              </div>
            </div>
            <div>
              {groupValues.map((value, i) => (
                <div
                  className={r ? "class-entry has-help" : "class-entry"}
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
                  {r === 1 && (
                    <button
                      className="help-mark"
                      aria-label={"Slip " + (i + 1) + ", help"}
                      aria-pressed={
                        group[i][2] === uncertain ? "mixed" : group[i][2] === 1
                      }
                      disabled={busy}
                      onClick={() =>
                        update(
                          groupValues,
                          group.map((a, k) =>
                            i === k
                              ? a[2] === 1
                                ? blank
                                : 1
                              : (a[2] ?? blank),
                          ),
                        )
                      }
                    >
                      {group[i][2] === uncertain ? "H?" : "H"}
                    </button>
                  )}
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
              disabled={(!total(counts) && !(r && help.asked.length)) || busy}
              onClick={() => step(r ? "result" : "teach")}
            >
              {total(counts)
                ? "Review " +
                  total(counts) +
                  (total(counts) === 1 ? " answer" : " answers")
                : "Review requests"}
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
              <small>Ask how they chose their answer.</small>
            </div>
            <div>
              <p>
                <b>{t.ideas[choice][1]}</b>
              </p>
              <div className="board-example">
                <div className="mini-board">
                  <svg viewBox="0 0 1000 510" aria-hidden="true">
                    {t.drawing.map((m, i) => (
                      <Ink key={i} m={m} />
                    ))}
                  </svg>
                </div>
                {t === topics[0] && choice === 1 && (
                  <button
                    className="tile-link"
                    ref={tilesButton}
                    onClick={() => showTiles(true)}
                  >
                    <Play /> Move the 25 tiles
                  </button>
                )}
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
          <Requests
            topic={t}
            data={help}
            discussed={s.discussed}
            toggle={(id) =>
              change({
                discussed: s.discussed.includes(id)
                  ? s.discussed.filter((x) => x !== id)
                  : [...s.discussed, id],
              })
            }
          />
          <div className="class-split outcome">
            <div>
              <h3>
                {matched
                  ? before + " → " + after + " correct"
                  : "No matching slips"}
              </h3>
              <p>
                Out of {matched} slips with both answers. {unpaired} unpaired.
              </p>
            </div>
            <details className="breakdown">
              <summary>See the answer breakdown</summary>
              <div className="class-split">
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
                <div>
                  <h3>Second question</h3>
                  {stats(last, q.key, q.options)}
                  <p>
                    Correct answer · {letters[q.key]} · {q.options[q.key]}
                  </p>

                  <small>
                    {s.demo ? "These are simulated responses. " : ""}Bars
                    include all second answers. Only matched slips count toward
                    change.
                  </small>
                </div>
              </div>
            </details>
          </div>
          <div className="class-actions end">
            <button className="dark" onClick={() => step("support")}>
              Feedback cards <ArrowRight />
            </button>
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

            <button className="outline" onClick={() => setHome(true)}>
              Take-home lesson
            </button>
            <button
              onClick={() => {
                if (s.demo) showDetail(true);
                reset();
              }}
            >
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
      {!s.demo && (s.stage !== "start" || !protectedTab) && (
        <small className="class-foot">
          {protectedTab
            ? "Saved in this tab. Clear before sharing."
            : "Storage is unavailable. Reloading will lose these answers."}{" "}
          Photograph paper only.
        </small>
      )}
    </section>
  );
}
