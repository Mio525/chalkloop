import {
  useState,
  useEffect,
  useRef,
  useMemo,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Circle,
  Pencil,
  Play,
  ScanLine,
  QrCode,
  CloudCheck,
  Plus,
  ChevronRight,
  CircleHelp,
  Undo2,
  Redo2,
  Eraser,
  Type,
  X,
  Pause,
  Library,
  Trash2,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource/caveat/latin-700.css";
import "@fontsource/caveat/cyrillic-700.css";
import "./style.css";
import {
  sample,
  blank,
  simplify,
  validate,
  type Lesson,
  type Mark,
  type Step,
} from "./lesson";
import { moon } from "./moon";
import { encode } from "./pack";
import { Scan, Share } from "./Transfer";

const colors = ["#fff", "#ffe94e", "#a0f9d0", "#ff9987", "#093b2e"];
const key = "chalkloop.v1";
type Book = { lessons: Lesson[]; current: number };
function load(): Book {
  try {
    const b: Book = JSON.parse(localStorage.getItem(key)!);
    if (b.lessons[b.current] && b.lessons.every(validate)) return b;
  } catch {}
  return { lessons: [moon, sample], current: 0 };
}
function Modal({
  close,
  children,
}: {
  close: () => void;
  children: ReactNode;
}) {
  const d = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = d.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog aria-label="Lesson tools" ref={d} onCancel={close}>
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
function Ink({
  m,
  amount = 1,
  remove,
}: {
  m: Mark;
  amount?: number;
  remove?: () => void;
}) {
  const [x, y] = m.p;
  const props = {
    className: remove ? "removable" : "",
    onPointerDown: remove
      ? (e: PointerEvent) => {
          e.stopPropagation();
          remove();
        }
      : undefined,
  };
  if (amount <= 0) return null;
  if (m.r)
    return (
      <circle
        {...props}
        cx={x}
        cy={y}
        r={m.r * Math.min(1, amount * 1.3)}
        fill={colors[m.c]}
      />
    );
  if (m.t)
    return (
      <text
        {...props}
        x={x}
        y={y}
        fill={colors[m.c]}
        fontSize={m.size}
        opacity={Math.min(1, amount * 3)}
      >
        {m.t}
      </text>
    );
  if (m.p.length === 2)
    return <circle {...props} cx={x} cy={y} fill={colors[m.c]} r="4" />;
  return (
    <polyline
      {...props}
      points={m.p.join(" ")}
      stroke={colors[m.c]}
      fill="none"
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength="1"
      strokeDasharray={amount < 1 ? amount + " 1" : undefined}
    />
  );
}
function App() {
  const [book, setBook] = useState(load),
    [saved, save] = useState(true);
  const { lessons, current } = book,
    lesson = lessons[current];
  const [idx, select] = useState(lesson === sample || lesson === moon ? 1 : 0),
    [watch, view] = useState(false),
    [modal, show] = useState("");
  const [past, undo] = useState<Lesson[]>([]),
    [future, redo] = useState<Lesson[]>([]);
  const [color, paint] = useState(0),
    [tool, pick] = useState("Pen"),
    [line, draw] = useState<number[]>([]),
    [point, place] = useState([0, 0]);
  const [time, seek] = useState(1),
    [playing, play] = useState(false),
    [speed, rate] = useState(1);
  const [answer, respond] = useState(""),
    [result, grade] = useState(""),
    [ready, setReady] = useState(location.protocol === "file:");
  const [error, warn] = useState("");
  const { steps } = lesson,
    step = steps[idx],
    quiz = step.quiz;
  const locked = watch && !!quiz && !result;
  const duration = Math.max(1800, Math.min(12000, step.marks.length * 600));
  const code = useMemo(() => encode(lesson), [lesson]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(book));
      save(true);
    } catch {
      save(false);
    }
  }, [book]);
  useEffect(() => {
    if (
      import.meta.env.PROD &&
      location.protocol !== "file:" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker
        .register("./sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
          if (navigator.serviceWorker.controller) setReady(true);
          else
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => setReady(true),
              { once: true },
            );
        })
        .catch(() => setReady(false));
    }
  }, []);
  useEffect(() => {
    if (!playing) return;
    let id = 0,
      last = performance.now();
    const tick = (now: number) => {
      const delta = ((now - last) * speed) / duration;
      last = now;
      seek((t) => Math.min(1, t + delta));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, duration, speed]);
  useEffect(() => {
    if (time >= 1) play(false);
  }, [time]);
  function close() {
    show("");
    warn("");
  }
  function go(
    i: number,
    replay = false,
    question: Step["quiz"] | null = steps[i]?.quiz,
  ) {
    select(i);
    respond("");
    grade("");
    seek(replay ? 0 : 1);
    play(replay && !question);
    draw([]);
    pick("Pen");
    close();
  }
  function open(l: Lesson, i = -1, asStudent = false) {
    setBook({
      lessons: i < 0 ? [...lessons, l] : lessons,
      current: i < 0 ? lessons.length : i,
    });
    undo([]);
    redo([]);
    view(asStudent);
    go(0, asStudent, l.steps[0].quiz ?? null);
  }
  function replace(l: Lesson, i = idx) {
    setBook({
      lessons: lessons.map((x, j) => (current === j ? l : x)),
      current,
    });
    go(Math.min(i, l.steps.length - 1));
  }
  function commit(l: Lesson, i = idx) {
    try {
      encode(l);
    } catch {
      warn("Lesson limit reached. Save a file and start a new lesson.");
      return;
    }
    undo([...past.slice(-39), lesson]);
    redo([]);
    replace(l, i);
    pick(tool);
  }
  function update(change: Partial<Step>) {
    commit({
      ...lesson,
      steps: steps.map((s, j) => (j === idx ? { ...s, ...change } : s)),
    });
  }
  function add(m: Mark) {
    update({ marks: [...step.marks, m] });
  }
  function xy(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.round(
        Math.min(1000, Math.max(0, ((e.clientX - r.left) * 1000) / r.width)),
      ),
      Math.round(
        Math.min(510, Math.max(0, ((e.clientY - r.top) * 510) / r.height)),
      ),
    ];
  }
  function disk(p: number[]): Mark {
    const [x, y, ex = x, ey = y] = p;
    return {
      c: color,
      p: [x, y],
      r: Math.max(
        1,
        Math.min(
          500,
          x,
          1000 - x,
          y,
          510 - y,
          Math.round(Math.hypot(ex - x, ey - y)),
        ),
      ),
    };
  }
  function capture(e: PointerEvent<SVGSVGElement>) {
    if (watch || !e.isPrimary || e.button !== 0) return;
    play(false);
    seek(1);
    if (tool === "Text") {
      place(xy(e));
      show("text");
    }
    if (tool === "Pen" || tool === "Circle") {
      e.currentTarget.setPointerCapture(e.pointerId);
      draw(xy(e));
    }
  }
  function form(
    fields: [string, string, number, boolean?][],
    onSave: (v: string[]) => void,
    extra?: ReactNode,
  ) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const values = fields.map(([name]) => String(f.get(name)).trim());
          if (values.some((v, i) => !v && !fields[i][3])) {
            warn("Fill in the required fields.");
            return;
          }
          onSave(values);
        }}
      >
        {fields.map(([name, value, max, optional], i) => (
          <label key={name}>
            {name}
            {optional ? " (optional)" : ""}
            {max > 100 ? (
              <textarea
                autoFocus={!i}
                name={name}
                required={!optional}
                maxLength={max}
                defaultValue={value}
              />
            ) : (
              <input
                autoFocus={!i}
                name={name}
                required={!optional}
                maxLength={max}
                defaultValue={value}
              />
            )}
          </label>
        ))}
        <div className="row actions">
          <button className="dark" type="submit">
            {modal === "new" ? "Create lesson" : "Save"}
          </button>
          {extra}
        </div>
      </form>
    );
  }
  function describe() {
    if (modal === "share")
      return (
        <Share
          code={code}
          title={lesson.title}
          replay={(l) => open(l, -1, true)}
        />
      );
    if (modal === "scan") return <Scan open={(l) => open(l, -1, true)} />;
    if (modal === "library")
      return (
        <>
          <h2>My lessons</h2>
          <p>
            Stored in this browser. Save a lesson file before clearing your
            data.
          </p>
          {lessons.map((l, i) => (
            <div className="row item" key={i}>
              <button onClick={() => open(l, i)}>
                {l.title}
                {i === current ? " •" : ""}
              </button>
              {i !== current && (
                <button
                  aria-label={"Delete " + l.title}
                  onClick={() => {
                    if (confirm("Delete this local lesson?"))
                      setBook({
                        lessons: lessons.filter((_, j) => j !== i),
                        current: current - (i < current ? 1 : 0),
                      });
                  }}
                >
                  <Trash2 />
                </button>
              )}
            </div>
          ))}
          <p>Fresh examples</p>
          <div className="row actions">
            <button className="outline" onClick={() => open(moon)}>
              Moon
            </button>
            <button className="outline" onClick={() => open(sample)}>
              Triangle
            </button>
          </div>
        </>
      );
    if (modal === "help")
      return (
        <>
          <h2>How Chalkloop works</h2>
          <p>
            Make a lesson with a pen or text. Select the highlighted step again
            to edit its caption. Each step adds to the board. Erase a mark on
            the step that created it.
          </p>
          <p>
            Questions come before their step’s new marks. Watch to try one.
            Answers are stored in the lesson for self-checks, so use this for
            practice only.
          </p>
          <p>
            Choose Share lesson to print or display codes. Each device needs
            Chalkloop loaded first. Use Scan to receive even if one code is
            missing. Anyone with the codes can read the lesson. Avoid personal
            data.
          </p>
          <p>
            {ready
              ? "This copy is ready offline."
              : "Keep the app open until offline setup finishes. If unavailable, use the standalone HTML."}
          </p>
        </>
      );
    if (modal === "new" || modal === "title")
      return (
        <>
          <h2>{modal === "new" ? "New lesson" : "Rename lesson"}</h2>
          {form(
            [["Lesson title", modal === "new" ? "" : lesson.title, 80]],
            ([title]) =>
              modal === "new"
                ? open(blank(title))
                : commit({ ...lesson, title }),
          )}
        </>
      );
    if (modal === "text")
      return (
        <>
          <h2>Place text</h2>
          {form([["Board text", "", 60]], ([t]) => {
            const ctx = document.createElement("canvas").getContext("2d")!;
            ctx.font = "700 72px Caveat, cursive";
            const w = ctx.measureText(t).width,
              size = Math.max(12, Math.min(72, Math.floor((940 * 72) / w)));
            if ((w * size) / 72 > 960) {
              warn("Shorten this line to fit.");
              return;
            }
            add({
              t,
              c: color,
              size,
              p: [
                Math.max(
                  14,
                  Math.min(point[0], Math.floor(980 - (w * size) / 72)),
                ),
                Math.max(size, Math.min(480, point[1])),
              ],
            });
            pick("Pen");
          })}
        </>
      );
    if (modal === "quiz")
      return (
        <>
          <h2>{quiz ? "Edit" : "Add"} question</h2>
          <p>
            Asked before this step is revealed. Use a short answer with one
            spelling.
          </p>
          {form(
            [
              ["Question", quiz?.prompt ?? "", 160],
              ["Correct answer", quiz?.answer ?? "", 80],
              ["Explanation", quiz?.why ?? "", 300, true],
            ],
            ([prompt, answer, why]) =>
              update({ quiz: { prompt, answer, why } }),
            quiz && (
              <button type="button" onClick={() => update({ quiz: undefined })}>
                Remove question
              </button>
            ),
          )}
        </>
      );
    const fresh = modal === "add";
    return (
      <>
        <h2>{fresh ? "Add step" : "Edit step"}</h2>
        {form(
          [
            ["Step name", fresh ? "" : step.name, 60],
            ["Caption", fresh ? "" : step.note, 300, true],
          ],
          ([name, note]) =>
            fresh
              ? commit(
                  { ...lesson, steps: [...steps, { name, note, marks: [] }] },
                  steps.length,
                )
              : update({ name, note }),
          !fresh && steps.length > 1 && (
            <button
              type="button"
              onClick={() => {
                if (confirm("Remove this step and its drawings?"))
                  commit({
                    ...lesson,
                    steps: steps.filter((_, i) => i !== idx),
                  });
              }}
            >
              <Trash2 />
              Delete step
            </button>
          ),
        )}
      </>
    );
  }
  return (
    <>
      <header>
        <div className="bar row">
          <button
            className="brand"
            onClick={() => show("library")}
            title="My lessons"
          >
            <svg viewBox="0 0 80 50">
              <path
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                d="M4 44C29 42 61 8 43 5C22 2 21 68 74 24M72 30L74 24L68 25"
              />
            </svg>
            Chalkloop
          </button>
          <div className="switch row">
            <button
              aria-pressed={!watch}
              onClick={() => {
                view(false);
                go(idx);
              }}
            >
              <Pencil />
              Edit
            </button>
            <button
              aria-pressed={watch}
              onClick={() => {
                view(true);
                go(0, true);
              }}
            >
              <Play />
              Watch
            </button>
          </div>
          <div className="row">
            <button onClick={() => show("scan")}>
              <ScanLine />
              Scan
            </button>
            <button className="dark" onClick={() => show("share")}>
              <QrCode />
              Share<span className="wide"> lesson</span>
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="title row">
          <h1>
            {lesson.title}
            {!watch && (
              <button aria-label="Rename lesson" onClick={() => show("title")}>
                <Pencil />
              </button>
            )}
          </h1>
          <span className="saved row">
            <CloudCheck />
            {saved ? "Saved on device" : "Unsaved • export file"}
          </span>
          <button className="outline" onClick={() => show("new")}>
            <Plus />
            New lesson
          </button>
        </div>
        {!modal && error && <p role="alert">{error}</p>}
        <div className="layout">
          <section>
            <div className="board">
              <svg
                className={"canvas " + (watch ? "watch" : tool)}
                viewBox="0 0 1000 510"
                aria-label={step.name + " " + step.note}
                onPointerDown={capture}
                onPointerMove={(e) => {
                  if (
                    line.length &&
                    line.length < 4094 &&
                    e.currentTarget.hasPointerCapture(e.pointerId)
                  )
                    draw([
                      ...(tool === "Circle" ? line.slice(0, 2) : line),
                      ...xy(e),
                    ]);
                }}
                onPointerCancel={() => draw([])}
                onPointerUp={(e) => {
                  if (
                    line.length &&
                    e.currentTarget.hasPointerCapture(e.pointerId)
                  ) {
                    if (tool === "Circle") {
                      add(disk([...line.slice(0, 2), ...xy(e)]));
                      draw([]);
                      return;
                    }
                    const p = simplify([...line, ...xy(e)]);
                    add({
                      c: color,
                      p:
                        p.length === 4 && p[0] === p[2] && p[1] === p[3]
                          ? p.slice(0, 2)
                          : p,
                    });
                    draw([]);
                  }
                }}
              >
                {steps.slice(0, idx + 1).map((s, i) => (
                  <g key={i}>
                    {s.marks.map((m, j) => (
                      <Ink
                        key={j}
                        m={m}
                        amount={
                          i < idx
                            ? 1
                            : locked
                              ? 0
                              : Math.min(1, time * s.marks.length - j)
                        }
                        remove={
                          !watch && tool === "Eraser" && i === idx
                            ? () =>
                                update({
                                  marks: s.marks.filter((_, a) => a !== j),
                                })
                            : undefined
                        }
                      />
                    ))}
                  </g>
                ))}
                {line.length > 0 && (
                  <Ink
                    m={tool === "Circle" ? disk(line) : { c: color, p: line }}
                  />
                )}
              </svg>
              {!watch ? (
                <div className="toolbar row">
                  {[Pencil, Eraser, Type, Circle].map((Icon, i) => {
                    const t = ["Pen", "Eraser", "Text", "Circle"][i];
                    return (
                      <button
                        key={t}
                        aria-pressed={tool === t}
                        aria-label={t}
                        title={
                          [
                            "Draw",
                            "Erase a mark on this step",
                            "Tap the board to place text",
                            "Drag from the center to draw a filled circle",
                          ][i]
                        }
                        onClick={() => {
                          pick(t);
                          play(false);
                          seek(1);
                        }}
                      >
                        <Icon />
                      </button>
                    );
                  })}
                  <i />
                  {colors.slice(0, 4).map((c, i) => (
                    <button
                      key={c}
                      className="swatch"
                      aria-label={["White", "Yellow", "Mint", "Coral"][i]}
                      aria-pressed={color === i}
                      onClick={() => {
                        paint(i);
                        if (tool === "Eraser") pick("Pen");
                      }}
                    >
                      <span style={{ backgroundColor: c }} />
                    </button>
                  ))}
                  <i />
                  <button
                    aria-label="Undo"
                    disabled={!past.length}
                    onClick={() => {
                      redo([lesson, ...future]);
                      undo(past.slice(0, -1));
                      replace(past.at(-1)!);
                    }}
                  >
                    <Undo2 />
                  </button>
                  <button
                    aria-label="Redo"
                    disabled={!future.length}
                    onClick={() => {
                      undo([...past, lesson]);
                      redo(future.slice(1));
                      replace(future[0]);
                    }}
                  >
                    <Redo2 />
                  </button>
                </div>
              ) : (
                <div className="caption">
                  {locked ? "Predict the next step" : step.note || step.name}
                </div>
              )}
            </div>
            <div className="playback row">
              <button
                disabled={locked}
                onClick={() => {
                  if (!playing && time >= 1) seek(0);
                  play(!playing);
                }}
              >
                {playing ? (
                  <>
                    <Pause />
                    Pause
                  </>
                ) : (
                  <>
                    <Play />
                    {time > 0 && time < 1 ? "Resume" : "Replay step"}
                  </>
                )}
              </button>
              <input
                type="range"
                aria-label="Step position"
                min="0"
                max="1"
                step=".001"
                disabled={locked}
                value={locked ? 0 : time}
                onChange={(e) => {
                  play(false);
                  seek(+e.target.value);
                }}
              />
              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(e) => rate(+e.target.value)}
              >
                {[0.5, 1, 1.5, 2].map((v) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </div>
          </section>
          <aside>
            {watch && quiz && (
              <div className="question">
                <h2>{quiz.prompt}</h2>
                {locked ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!answer.trim()) return;
                      grade(
                        answer.trim().normalize().toLowerCase() ===
                          quiz.answer.normalize().toLowerCase()
                          ? "Correct!"
                          : "Compare your answer",
                      );
                      seek(0);
                      play(true);
                    }}
                  >
                    <input
                      aria-label="Your answer"
                      placeholder="Your answer"
                      maxLength={80}
                      required
                      value={answer}
                      onChange={(e) => respond(e.target.value)}
                    />
                    <button className="dark">Check answer</button>
                  </form>
                ) : (
                  <>
                    <strong>
                      {result} · {quiz.answer}
                    </strong>
                    <p>{quiz.why}</p>
                    <button onClick={() => go(idx, true)}>Try again</button>
                  </>
                )}
              </div>
            )}
            {watch && !locked && (
              <button
                className="dark full"
                onClick={() => go((idx + 1) % steps.length, true)}
              >
                {idx + 1 === steps.length ? "Start over" : "Next step"}
                <ArrowRight />
              </button>
            )}
            <h2>
              Steps <small>{steps.length}</small>
            </h2>
            <div className="steps">
              {steps.map((s, i) => (
                <button
                  key={i}
                  className="step"
                  aria-current={i === idx ? "step" : undefined}
                  title={!watch && i === idx ? "Edit step" : s.name}
                  onClick={() =>
                    !watch && i === idx ? show("step") : go(i, watch)
                  }
                >
                  <b>{i + 1}</b>
                  <span>
                    {s.name}
                    {s.note && !(watch && s.quiz && (idx !== i || locked)) && (
                      <em>{s.note}</em>
                    )}
                  </span>
                  {s.quiz ? <CircleHelp /> : <ChevronRight />}
                </button>
              ))}
            </div>
            {!watch && (
              <>
                <button
                  className="outline full dashed"
                  disabled={steps.length >= 32}
                  onClick={() => show("add")}
                >
                  <Plus />
                  Add step
                </button>
                <button className="outline full" onClick={() => show("quiz")}>
                  <CircleHelp />
                  {quiz ? "Edit question" : "Add question"}
                </button>
              </>
            )}
          </aside>
        </div>
        <footer className="row">
          <button onClick={() => show("library")}>
            <Library />
            My lessons
          </button>
          <button onClick={() => show("help")}>
            <BookOpen />
            How it works
          </button>
          <span>
            {ready ? "Ready offline" : "Offline setup unavailable or pending"}
          </span>
        </footer>
      </main>
      {modal && (
        <Modal close={close}>
          {describe()}
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
