import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowDown,
  ArrowRight,
  Play,
  Printer,
  RotateCcw,
  Scissors,
} from "lucide-react";
import { frames } from "./pack";
import { tile, restore } from "./codec";
import type { Lesson } from "./lesson";
import "./paper.css";

function Diagram({ a, b }: { a: number; b: number }) {
  const u = 205 / Math.max(2 * a + b, 2 * b + a);
  const A = a * u,
    B = b * u,
    x = 116 - B / 2,
    y = 115 + A / 2;
  return (
    <svg viewBox="0 0 232 230" aria-hidden="true">
      <defs>
        <pattern id="units" width={u} height={u} patternUnits="userSpaceOnUse">
          <path
            d={`M0 ${u}V0H${u}`}
            fill="none"
            stroke="#172f36"
            strokeWidth=".85"
          />
        </pattern>
      </defs>
      {[
        [x - A, y - A, A, 0, "#7db7db"],
        [x, y, B, 0, "#ed8961"],
        [
          x,
          y - A,
          Math.hypot(A, B),
          (-Math.atan2(b, a) * 180) / Math.PI,
          "#f6ca59",
        ],
      ].map(([xx, yy, l, angle, color], i) => (
        <g key={i} transform={`translate(${xx} ${yy}) rotate(${angle})`}>
          <rect
            width={l}
            height={l}
            fill={String(color)}
            stroke="#1a3435"
            strokeWidth="1.4"
          />
          <rect width={l} height={l} fill="url(#units)" />
        </g>
      ))}
      <path
        d={`M${x} ${y - A}V${y}h${B}Z M${x} ${y - 8}h8v8`}
        fill="none"
        stroke="#183031"
        strokeWidth="1.45"
      />
    </svg>
  );
}

export function Paper({
  code,
  lesson,
  enter,
}: {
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
    el.style.setProperty("--dy", y + "px");
    el.style.setProperty("--dx", x + "px");
    el.style.setProperty("--twist", x * 0.36 + "deg");
    el.classList.add("pulling");
  }
  function release(e: PointerEvent<HTMLButtonElement>, i: number) {
    const origin = pull.current;
    if (!origin || origin.id !== e.pointerId) return;
    pull.current = null;
    const el = e.currentTarget;
    el.classList.remove("pulling");
    if (e.type === "pointerup" && e.clientY - origin.y > 24) {
      void tear(i);
      return;
    }
    el.removeAttribute("style");
  }
  return (
    <main className="desk" id="paper">
      <div className="desk-inner">
        <div className="stock">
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
              ) : (
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <path
                    stroke="#102e30"
                    strokeWidth="4"
                    fill="#f7d373"
                    d="M18 22L50 9L86 32L84 76L45 91L12 64Z M18 22L45 49L86 32M45 49V91"
                  />
                </svg>
              )}
            </div>
            <div className="print-note">
              <span>Scan any two in Chalkloop</span>
              <span>{size} bytes</span>
            </div>
            <div className="print-only">
              Load mio525.github.io/chalkloop/ before going offline. Choose Scan
              and read the codes one at a time.
              <div className="write-back">
                <b>
                  Stuck? Choose “Ask about this step” and write the code here.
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
            <h2>
              {copy
                ? lesson.steps.length === 1
                  ? "Lesson recovered."
                  : "All " + lesson.steps.length + " steps survived."
                : error
                  ? "Try again."
                  : busy
                    ? "Reading the page…"
                    : "Tear off a code."}
            </h2>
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
                    : "These three tabs hold a whole lesson. Pull one down and see if the other two can still play it offline.")}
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
                Open lesson <ArrowRight />
              </button>
            )}
          </div>
          <button
            className="print-sheet"
            disabled={!images.length}
            onClick={() => window.print()}
          >
            <Printer />
            Print this sheet
          </button>
        </section>
      </div>
    </main>
  );
}
