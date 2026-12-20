import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  UsersRound,
  ArrowDown,
  Download,
  Play,
  Printer,
  RotateCcw,
  Scissors,
} from "lucide-react";
import { frames } from "./pack";
import { tile, restore } from "./codec";
import type { Lesson } from "./lesson";
import "./paper.css";
import { Ink } from "./Ink";
import { saveSheet } from "./sheetImage";

// A construction plate derived from the same legs as the interactive board.
function Diagram({ a, b }: { a: number; b: number }) {
  const unit = 238 / Math.max(2 * a + b, a + 2 * b);
  const A = a * unit,
    B = b * unit,
    C = Math.hypot(A, B);
  const x = 220 - B / 2,
    y = 130 + A / 2,
    top = y - A;
  const angle = (-Math.atan2(b, a) * 180) / Math.PI;
  const squares = [
    { x: x - A, y: top, side: A, turn: 0, ink: "#6cb7ff" },
    { x, y, side: B, turn: 0, ink: "#fc7848" },
    { x, y: top, side: C, turn: angle, ink: "#ffcb49" },
  ];
  return (
    <svg viewBox="0 0 440 260" fill="none" stroke="#17254c" aria-hidden="true">
      <defs>
        <pattern
          id="etch"
          width="3"
          height="3"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(37)"
        >
          <path d="M0 0V3" strokeWidth=".74" opacity=".5" />
        </pattern>
      </defs>
      <g strokeWidth=".9" opacity=".52">
        <circle cx={x} cy={y} r={A} strokeDasharray="3 4" />
        <path
          d={`M16 ${top}H424M16 ${y}H424M${x} 5V255M${x + B} 5V255M${x - 0.35 * B} ${top - 0.35 * A}l${B * 1.68} ${A * 1.68}`}
          strokeDasharray="5 4"
        />
        <path
          d={`M${x - A * 1.21} ${y}a${A * 1.21} ${A * 1.21} 0 0 1 ${A * 1.21} ${-A * 1.21} M${x} ${y + B * 1.18}a${B * 1.18} ${B * 1.18} 0 0 0 ${B * 1.18} ${-B * 1.18}`}
        />
        <path d="M20 24h12m-6-6v12M408 24h12m-6-6v12M20 236h12m-6-6v12M408 236h12m-6-6v12" />
      </g>
      {squares.map(({ x, y, side, turn, ink }, i) => {
        const lines = Array.from(
          { length: Math.ceil(side / unit - 1e-6) - 1 },
          (_, n) => (n + 1) * unit,
        )
          .map((v) => `M${v} 0V${side}M0 ${v}H${side}`)
          .join("");
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <rect width={side} height={side} fill={ink} strokeWidth="1.7" />
            <rect width={side} height={side} fill="url(#etch)" stroke="none" />
            <path d={lines} strokeWidth=".9" opacity=".76" />
          </g>
        );
      })}
      <path
        d={`M${x} ${top}V${y}h${B}Z M${x} ${y - 9}h9v9`}
        fill="#fffef9"
        strokeWidth="1.8"
      />
      {[
        [x, top],
        [x, y],
        [x + B, y],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.1" fill="#162140" stroke="none" />
      ))}
      <g
        fontFamily="Georgia,serif"
        fontStyle="italic"
        fontSize="26"
        textAnchor="middle"
        fill="#14244a"
        stroke="none"
      >
        <text x={x - A - 19} y={y - A / 2 + 7}>
          a
        </text>
        <text x={x + B + 19} y={y + B / 2 + 7}>
          b
        </text>
        <text x={x + A + B + 17} y={top + A - B + 6}>
          c
        </text>
      </g>
    </svg>
  );
}

export function Paper({
  code,
  lesson,
  enter,
  launchClass,
  active,
}: {
  launchClass: () => void;
  active: boolean;
  code: string;
  lesson: Lesson;
  enter: (copy?: Lesson) => void;
}) {
  const [images, setImages] = useState<string[]>([]);
  const [missing, setMissing] = useState(-1);
  const [copy, setCopy] = useState<Lesson>();
  const [error, fail] = useState("");
  const step = useRef<HTMLButtonElement>(null);
  const pull = useRef<{ y: number; x: number; id: number } | null>(null);
  const attempt = useRef(0);
  const size = atob(code.split(".")[2]).length;
  const sides = lesson.triangle;
  const stop = lesson.steps.findIndex((s) => s.quiz);
  const before = lesson.steps.slice(0, stop < 0 ? lesson.steps.length : stop);
  const marks = before.flatMap((step) => step.marks);
  const prompt = lesson.steps[stop]?.quiz?.prompt;
  const task =
    (sides ? "a = " + sides[0] + ", b = " + sides[1] + ". " : "") +
    (prompt ||
      before.find((s) => s.note)?.note ||
      "Sketch what you expect to see in this lesson.");
  const [exportError, setExportError] = useState(false);
  useEffect(() => {
    let done = false;
    Promise.all(frames(code).map(tile))
      .then((img) => {
        if (!done) setImages(img);
      })
      .catch(() => {
        if (!done) fail("Open the lesson to save a copy as a file.");
      });
    return () => {
      done = true;
      attempt.current++;
    };
  }, [code]);
  const busy = missing >= 0 && !copy && !error;
  const locked = images.length !== 3 || missing >= 0;
  async function tear(i: number) {
    if (locked) return;
    const id = ++attempt.current;
    setMissing(i);
    try {
      const result = await restore(
        images.filter((_, k) => k !== i),
        code,
      );
      if (id === attempt.current) {
        setCopy(result);
        requestAnimationFrame(() =>
          step.current?.focus({ preventScroll: true }),
        );
      }
    } catch {
      if (id === attempt.current)
        fail("Couldn’t read both codes. Reset the sheet to try again.");
    }
  }
  function reset() {
    attempt.current++;
    setMissing(-1);
    setCopy(undefined);
    fail("");
  }
  function start(e: PointerEvent<HTMLButtonElement>) {
    if (locked || !e.isPrimary || e.button !== 0) return;
    pull.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const origin = pull.current;
    if (!origin || origin.id !== e.pointerId) return;
    const y = Math.max(0, Math.min(105, e.clientY - origin.y)),
      x = Math.max(-20, Math.min(20, e.clientX - origin.x));
    const el = e.currentTarget;
    el.classList.add("pulling");
    el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${x * 0.29}deg)`;
  }
  function release(e: PointerEvent<HTMLButtonElement>, i: number) {
    const origin = pull.current;
    if (!origin || origin.id !== e.pointerId) return;
    pull.current = null;
    const el = e.currentTarget;
    el.classList.remove("pulling");
    el.style.removeProperty("transform");
    if (e.type === "pointerup" && e.clientY - origin.y > 24) {
      void tear(i);
      return;
    }
  }
  return (
    <main className="desk" id="paper">
      <div className="desk-inner">
        <div className="stock">
          <div className="pencil" aria-hidden="true">
            <i />
            <b />
          </div>
          <article className="print-face">
            <div className="print-head">
              <span>Chalkloop</span>
              <span>
                {lesson.steps.length}{" "}
                {lesson.steps.length === 1 ? "step" : "steps"}
              </span>
            </div>
            <div className="leaf">
              <div>
                <h1 className={lesson.title.length > 32 ? "long" : ""}>
                  {lesson.title}
                </h1>
                {sides ? <i>a² + b² = c²</i> : <p>{lesson.steps[0].name}</p>}
              </div>
              {sides ? (
                <Diagram a={sides[0]} b={sides[1]} />
              ) : marks.length ? (
                <svg
                  className="paper-board"
                  viewBox="0 0 1000 510"
                  aria-hidden="true"
                >
                  <rect width="1000" height="510" fill="#173997" rx="16" />
                  {marks.map((m, i) => (
                    <Ink m={m} key={i} />
                  ))}
                </svg>
              ) : (
                <p className="no-board">
                  {task.length > 125 ? task.slice(0, 122) + "…" : task}
                </p>
              )}
            </div>
            <section
              className={
                "print-only assignment" + (task.length > 145 ? " compact" : "")
              }
            >
              <b>Try it on paper</b>
              <div>{task}</div>
              <div className="work-lines" />
            </section>
            <div className="print-note">
              <span>Scan any two tabs</span>
              <span>{size} bytes</span>
            </div>
            <div className="print-only">
              Open mio525.github.io/chalkloop/ online first. Once loaded, choose
              Scan and read any two tabs.
              <div className="write-back">
                <b>
                  Write a question below or use “Ask about this step” for a
                  code.
                </b>
                <div>
                  {Array.from({ length: 12 }, (_, i) => (
                    <span key={i} />
                  ))}
                </div>
              </div>
            </div>
          </article>
          <div className="strip">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                className={"stub" + (missing === i ? " torn" : "")}
                disabled={locked}
                aria-label={
                  "Tear off " +
                  (i === 2 ? "spare code" : "code " + (i + 1)) +
                  " by hand"
                }
                onPointerDown={start}
                onPointerMove={move}
                onPointerCancel={(e) => release(e, i)}
                onPointerUp={(e) => release(e, i)}
                onClick={() => void tear(i)}
              >
                {images[i] ? (
                  <img src={images[i]} alt="" draggable="false" />
                ) : (
                  <span className="empty-code" />
                )}
                <span>
                  {i === 2 ? "Spare" : "Code " + (i + 1)}
                  <ArrowDown />
                </span>
              </button>
            ))}
          </div>
        </div>
        <section className="instructions">
          <div aria-live="polite" aria-atomic="true">
            <h1
              className={
                copy || busy || error
                  ? "result"
                  : lesson.title.length > 32
                    ? "name long"
                    : "name"
              }
            >
              {copy
                ? lesson.steps.length === 1
                  ? "Lesson recovered."
                  : "All " + lesson.steps.length + " steps survived."
                : error
                  ? "Try again."
                  : busy
                    ? "Reading the page…"
                    : lesson.title}
            </h1>
            <p>
              {error ||
                (copy
                  ? (missing === 2
                      ? "The two data codes were enough. "
                      : "The spare rebuilt code " + (missing + 1) + ". ") +
                    "All " +
                    size +
                    " bytes match the original lesson."
                  : busy
                    ? "Reading only the two codes left on the sheet."
                    : "Drag a tab down to tear it off. The other two can still replay the lesson offline.")}
            </p>
          </div>
          <div className="paper-actions">
            {copy ? (
              <button className="dark" ref={step} onClick={() => enter(copy)}>
                <Play fill="currentColor" />
                Play recovered lesson
              </button>
            ) : (
              <button
                className="dark"
                disabled={locked && !error}
                onClick={() => (error ? enter() : tear(0))}
              >
                {error ? (
                  <>
                    <Play />
                    Open lesson
                  </>
                ) : (
                  <>
                    <Scissors />
                    Tear off code 1
                  </>
                )}
              </button>
            )}
            {missing >= 0 ? (
              <button onClick={reset}>
                <RotateCcw />
                Reset sheet
              </button>
            ) : (
              <button onClick={() => enter()}>
                <Play fill="currentColor" /> Open lesson
              </button>
            )}
          </div>
          <button className="in-class" onClick={launchClass}>
            <UsersRound />
            {active ? "Return to class" : "Teach a class with one phone"}
          </button>
          <button
            className="print-sheet"
            disabled={!images.length}
            onClick={() => window.print()}
          >
            <Printer />
            Print this sheet
          </button>
          <button
            className="print-sheet save-image"
            disabled={images.length !== 3}
            onClick={() => {
              setExportError(false);
              void saveSheet(lesson.title, images).catch(() =>
                setExportError(true),
              );
            }}
          >
            <Download /> Save image
          </button>
          {exportError && (
            <p role="alert">Image unavailable. Try Print this sheet.</p>
          )}
        </section>
      </div>
    </main>
  );
}
