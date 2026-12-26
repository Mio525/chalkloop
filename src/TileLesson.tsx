import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import "./TileLesson.css";

// Twenty drawing units per tile. The two basis vectors of the square on
// the hypotenuse are (16,-12) and (12,16), both exactly one tile long.
// The four-by-four block nests inside a five-by-five block with a rim of nine.
const cells = Array.from({ length: 25 }, (_, i) => {
  const a = i < 9;
  const srcX = a ? -60 + (i % 3) * 20 : ((i - 9) % 4) * 20;
  const srcY = a ? Math.floor(i / 3) * 20 : -80 + Math.floor((i - 9) / 4) * 20;
  const col = a ? Math.min(i, 4) : (i - 9) % 4;
  const row = a ? Math.max(i - 4, 0) : 1 + Math.floor((i - 9) / 4);
  return { srcX, srcY, x: 16 * col + 12 * row, y: 60 - 12 * col + 16 * row, a };
});
const angle = (-Math.atan2(3, 4) * 180) / Math.PI;
const explanation =
  "Imagine squares built on each side of the triangle. The two smaller squares have 9 and 16 tiles, which add up to 25 tiles on the longest side. A 5-by-5 square fits those 25 tiles, so the hypotenuse is 5.";
export function TileLesson({
  close,
  inClass,
}: {
  close: () => void;
  inClass: boolean;
}) {
  const [step, go] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
    head.current?.closest("dialog")?.scrollTo(0, 0);
  }, []);
  const descriptions = [
    "A right triangle has a square on each side. There are 9 gold tiles on the side of length 3 and 16 green tiles on the side of length 4.",
    "The 25 tiles now fill the square on the hypotenuse. How many touch the triangle?",
    "Five numbered tiles run along the hypotenuse. Its length is 5 units.",
  ];
  return (
    <section className="classroom tile-lesson">
      <div className="class-top">
        <button className="backlink" onClick={close}>
          <ArrowLeft />
          {inClass ? "Class discussion" : "Back to Chalkloop"}
        </button>
        <span>Right triangles</span>
      </div>
      <div className="tile-grid">
        <div className="tile-panel">
          <svg
            viewBox="-78 -96 236 252"
            aria-label={descriptions[step]}
            role="img"
          >
            <g
              fill="none"
              stroke="#71a99e"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            >
              <path d="M0 0H-60V60H0M0 0V-80H80V0M80 0L140 80L60 140L0 60" />
            </g>
            <path d="M0 0H80L0 60Z" fill="#fff" />
            <path d="M0 8H8V0" stroke="#063e36" strokeWidth="1.6" fill="none" />
            <g
              fill="#082d27"
              fontSize="12"
              fontWeight="740"
              textAnchor="middle"
            >
              <text x="9" y="33">
                3
              </text>
              <text x="38" y="13">
                4
              </text>
              <text x="36" y="27">
                {step === 2 ? "5" : "?"}
              </text>
            </g>
            {cells.map(({ srcX, srcY, x, y, a }, i) => (
              <g
                key={i}
                className="moving-tile"
                style={{
                  transform:
                    "translate(" +
                    (step ? x : srcX) +
                    "px," +
                    (step ? y : srcY) +
                    "px) rotate(" +
                    (step ? angle : 0) +
                    "deg)",
                  transitionDelay: (step ? 24 - i : i) * 11 + "ms",
                }}
              >
                <rect
                  width="18.6"
                  height="18.6"
                  rx="2"
                  x=".7"
                  y=".7"
                  fill={
                    step === 2 && i < 5 ? "#fff" : a ? "#ffd675" : "#6de5b2"
                  }
                />
                {step === 2 && i < 5 && (
                  <text
                    x="10"
                    y="14"
                    fontSize="12"
                    textAnchor="middle"
                    fontWeight="800"
                    fill="#063e36"
                  >
                    {i + 1}
                  </text>
                )}
              </g>
            ))}
            <g fill="#fff" fontSize="14" fontWeight="700" textAnchor="middle">
              <text x="-30" y="-8">
                3²
              </text>
              <text x="94" y="-35">
                4²
              </text>
              <text x="-22" y="111">
                {step === 0 ? "9 + 16" : step === 1 ? "25 tiles" : "5 × 5"}
              </text>
            </g>
          </svg>
        </div>
        <div className="tile-copy">
          <h2 id="class-title" ref={head} tabIndex={-1}>
            How long is the hypotenuse?
          </h2>
          <div aria-live="polite" aria-atomic="true">
            <p>
              {step === 0
                ? "Can all 9 gold tiles and 16 green tiles fit in the square on the long side?"
                : step === 1
                  ? "The square holds 25 tiles. Count just the tiles touching the triangle."
                  : explanation}
            </p>
          </div>
          <button className="dark" onClick={() => go((step + 1) % 3)}>
            {step === 0
              ? "Move the tiles"
              : step === 1
                ? "Count one edge"
                : "Try again"}
            {step === 2 ? <RotateCcw /> : <ArrowRight />}
          </button>
        </div>
      </div>
    </section>
  );
}
