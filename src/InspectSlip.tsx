import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import type { Check as Question } from "./lesson";
import type { scanPhoto } from "./Slip";
import { letters } from "./topics";
import {
  blank,
  uncertain,
  project,
  choiceX,
  rowY,
  helpX,
  helpY,
  type Reading,
} from "./slips";
import "./InspectSlip.css";

export type Scan = Awaited<ReturnType<typeof scanPhoto>>;

// Copy just this slip from the same pixels the reader used. No new decoding,
// image uploads or persistent thumbnails. Coordinates are in the printed frame.
function drawSlip(
  source: HTMLCanvasElement,
  dest: HTMLCanvasElement,
  frame: NonNullable<Reading["frame"]>,
) {
  const map = project(frame);
  if (!map) throw Error();
  const x0 = Math.min(...frame.map((p) => p[0])),
    y0 = Math.min(...frame.map((p) => p[1]));
  // Include the next pixel so rotated edges can be interpolated smoothly.
  const width = Math.max(...frame.map((p) => p[0])) - x0 + 2;
  const height = Math.max(...frame.map((p) => p[1])) - y0 + 2;
  const raw = source.getContext("2d")!.getImageData(x0, y0, width, height);
  const input = raw.data;
  const ctx = dest.getContext("2d")!;
  const output = ctx.createImageData(400, 260);
  const pixels = output.data;
  const stride = width * 4;
  for (let y = 0; y < 260; y++)
    for (let x = 0; x < 400; x++) {
      const [u, v] = map(x + 0.5, y + 0.5);
      const left = Math.floor(u),
        top = Math.floor(v);
      const dx = u - left,
        dy = v - top;
      const offset = (top - y0) * stride + (left - x0) * 4;
      const destIndex = (y * 400 + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const a = offset + channel,
          b = a + stride;
        pixels[destIndex + channel] =
          (1 - dy) * ((1 - dx) * input[a] + dx * input[a + 4]) +
          dy * ((1 - dx) * input[b] + dx * input[b + 4]);
      }
      pixels[destIndex + 3] = 255;
    }
  ctx.putImageData(output, 0, 0);
}

function label(value: number, question: Question) {
  if (value === uncertain) return "Unclear";
  if (value === blank) return "Blank";
  return letters[value] + " · " + question.options[value];
}

export function InspectSlip({
  scan,
  round,
  question,
  group,
  number,
  demo,
  close,
  correct,
}: {
  scan: Scan;
  round: number;
  question: Question;
  group: number[][];
  number: number;
  demo: boolean;
  close: () => void;
  correct: (i: number, mark: number, help: number) => void;
}) {
  const [index, select] = useState(0);
  const [failed, fail] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const matches = scan.readings.filter((r) => r.id === index);
  const read = matches.length === 1 ? matches[0] : undefined;
  const mark = group[index][round],
    help = group[index][2] ?? blank;
  const original = read?.marks[round] ?? blank,
    request = read?.help ?? blank;
  const edited =
    !!read && (mark !== original || (round === 1 && help !== request));
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
    head.current?.closest("dialog")?.scrollTo(0, 0);
  }, []);
  useLayoutEffect(() => {
    fail(false);
    if (read?.frame && canvas.current) {
      try {
        drawSlip(scan.canvas, canvas.current, read.frame);
      } catch {
        fail(true);
      }
    }
  }, [read, scan]);
  const flags = (v: number) =>
    round === 0
      ? ""
      : v === 1
        ? " · Help requested"
        : v === uncertain
          ? " · Check H"
          : " · No H";
  return (
    <section className="classroom one-slip">
      <div className="class-top">
        <button className="backlink" onClick={close}>
          <ArrowLeft />
          All slips
        </button>
        <span>
          {demo ? "Simulated" : "Group " + number} · Row {round + 1}
        </span>
      </div>
      <div className="slip-inner">
        <h2 tabIndex={-1} ref={head} id="class-title" aria-live="polite">
          Slip {index + 1} of {group.length}
        </h2>
        <div className="slip-grid">
          <div>
            <div className="scan-crop">
              {read?.frame && (
                <canvas
                  width={400}
                  height={260}
                  ref={canvas}
                  hidden={failed}
                  role="img"
                  aria-label={"Upright photo of slip " + (index + 1)}
                />
              )}
              {read?.frame && !failed ? (
                <svg viewBox="0 0 400 260" aria-hidden="true">
                  {original >= 0 && (
                    <circle
                      cx={choiceX[original]}
                      cy={rowY[round]}
                      r={25}
                      stroke="#008664"
                    />
                  )}
                  {round === 1 && request === 1 && (
                    <circle cx={helpX} cy={helpY} r={18} stroke="#c04e00" />
                  )}
                </svg>
              ) : (
                <p>
                  {matches.length > 1
                    ? "More than one slip has this number."
                    : !read
                      ? "This number was missing from the scan."
                      : "Preview unavailable."}{" "}
                  Check the paper and enter the marks by hand.
                </p>
              )}
            </div>
            {read && (
              <p className="detected">
                Scanner read{" "}
                <b>
                  {label(original, question)}
                  {flags(request)}
                </b>
              </p>
            )}
          </div>
          <div>
            <h3>Check row {round + 1}</h3>
            <p>{question.question}</p>
            <div
              role="group"
              aria-label="Answer on paper"
              className="slip-answers"
            >
              {question.options.map((text, k) => (
                <button
                  key={k}
                  aria-pressed={k === mark}
                  onClick={() => correct(index, k === mark ? blank : k, help)}
                >
                  <b>{letters[k]}</b>
                  <span>{text}</span>
                  {k === mark && <Check />}
                </button>
              ))}
            </div>
            {round === 1 && (
              <button
                className="slip-help"
                aria-pressed={help === uncertain ? "mixed" : help === 1}
                onClick={() => correct(index, mark, help === 1 ? blank : 1)}
              >
                <b>H</b>{" "}
                {help === uncertain ? "Unclear · Check H" : "Help requested"}
                {help === 1 && <Check />}
              </button>
            )}
            <div className="slip-current">
              <span role="status">
                {mark === uncertain || (round === 1 && help === uncertain)
                  ? "Check the paper for unclear marks."
                  : edited
                    ? "Updated · " + label(mark, question) + flags(help)
                    : mark === blank
                      ? "Tap an answer to record it."
                      : "Tap the selected answer to clear it."}
              </span>
              {edited && (
                <button
                  aria-label="Restore scanner reading"
                  onClick={() => correct(index, original, request)}
                >
                  <RotateCcw />
                  Restore
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="slip-nav">
          <button disabled={!index} onClick={() => select(index - 1)}>
            <ArrowLeft />
            Previous
          </button>
          <button
            className="dark"
            onClick={() =>
              index === group.length - 1 ? close() : select(index + 1)
            }
          >
            {index === group.length - 1 ? "Done" : "Next slip"}
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  );
}
