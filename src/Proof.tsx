import { useState, useEffect } from "react";
import { ArrowRight, Pause, MoveRight, Undo2 } from "lucide-react";
import { pieces } from "./rearrange";
import "./proof.css";

export function Proof({
  sides: [a, b],
  close,
}: {
  sides: [number, number];
  close: () => void;
}) {
  const [t, seek] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reverse, backwards] = useState(false);
  const side = a + b,
    area = a * a + b * b,
    unit = 360 / side;
  const xy = (n: number) => n * unit;
  const ax = xy(a),
    by = xy(b);
  const atStart = t === 0,
    atEnd = t === 1;
  useEffect(() => {
    if (!playing) return;
    let id = 0,
      last = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(80, now - last) / 3000;
      last = now;
      seek((p) => Math.min(1, Math.max(0, p + (reverse ? -delta : delta))));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, reverse]);
  useEffect(() => {
    if (playing && (reverse ? atStart : atEnd)) setPlaying(false);
  }, [atStart, atEnd, playing, reverse]);
  function toggle() {
    if (playing) {
      setPlaying(false);
      return;
    }
    const reverseNext = atEnd || (!atStart && reverse);
    backwards(reverseNext);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      seek(reverseNext ? 0 : 1);
    else setPlaying(true);
  }
  const gold = "#ffcb41",
    teal = "#3ce9dc",
    violet = "#cfadff";
  const original = Math.max(0, 1 - t * 6),
    final = Math.max(0, t * 6 - 5);
  const text = atStart
    ? "One square on the hypotenuse"
    : atEnd
      ? "Two squares on the legs"
      : "Same triangles, same uncovered area";
  return (
    <div className="proof">
      <div className="proof-art">
        <svg
          role="img"
          aria-label={
            text +
            ". The four triangles leave " +
            area +
            " square units uncovered."
          }
          viewBox="-36 -36 432 432"
        >
          <defs>
            <pattern
              id="tiny"
              width={unit}
              height={unit}
              patternUnits="userSpaceOnUse"
            >
              <path
                d={`M0,${unit}V0H${unit}`}
                stroke="white"
                opacity=".24"
                fill="none"
              />
            </pattern>
          </defs>
          <rect width="360" height="360" fill={gold} fillOpacity=".29" />
          <g opacity={final}>
            <rect
              x={ax}
              width={by}
              height={by}
              fill="#332952"
              stroke={violet}
              strokeWidth="3"
            />
            <rect
              y={by}
              width={ax}
              height={ax}
              fill="#0b454b"
              stroke={teal}
              strokeWidth="3"
            />
          </g>
          <rect
            width="360"
            height="360"
            fill="url(#tiny)"
            opacity={1 - original}
          />
          {pieces(a, b, t).map((p, i) => (
            <g key={i}>
              <polygon
                points={p.map(([x, y]) => xy(x) + "," + xy(y)).join(" ")}
                fill="#182c50"
                stroke="#bed8ff"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle
                cx={xy(p[0][0] * 0.56 + p[1][0] * 0.22 + p[2][0] * 0.22)}
                cy={xy(p[0][1] * 0.56 + p[1][1] * 0.22 + p[2][1] * 0.22)}
                r="4"
                fill="#9abdeb"
              />
            </g>
          ))}
          <rect
            width="360"
            height="360"
            fill="none"
            stroke="#eef4ff"
            strokeWidth="2.5"
          />
          <g textAnchor="middle" fontSize="19" fill="#eaf2ff" fontWeight="600">
            <text x={ax / 2} y="-12">
              {a}
            </text>
            <text x={ax + by / 2} y="-12">
              {b}
            </text>
            <text x="-19" y={by / 2 + 6}>
              {b}
            </text>
            <text x="-19" y={by + ax / 2 + 6}>
              {a}
            </text>
          </g>
          <g opacity={original}>
            <path
              d={`M${ax},0 L360,${ax} L${by},360 L0,${by}Z`}
              fill="none"
              stroke={gold}
              strokeWidth="3"
            />
            <text
              x="180"
              y="174"
              textAnchor="middle"
              fontSize="66"
              fontWeight="650"
              fill={gold}
            >
              {area}
            </text>
            <text
              x="180"
              y="210"
              textAnchor="middle"
              fontSize="22"
              fill="#ffeabb"
            >
              square units
            </text>
          </g>
          <g
            textAnchor="middle"
            fontWeight="700"
            dominantBaseline="central"
            opacity={final}
          >
            <text
              x={ax / 2}
              y={by + ax / 2}
              fill={teal}
              fontSize={Math.min(55, ax * 0.5)}
            >
              {a * a}
            </text>
            <text
              x={ax + by / 2}
              y={by / 2}
              fill={violet}
              fontSize={Math.min(55, by * 0.5)}
            >
              {b * b}
            </text>
          </g>
        </svg>
        <div className="row proof-track">
          <span>c²</span>
          <input
            aria-label="Move the triangles"
            aria-valuetext={text}
            type="range"
            min="0"
            max="100"
            step="1"
            value={Math.round(t * 100)}
            onChange={(e) => {
              setPlaying(false);
              backwards(false);
              seek(+e.target.value / 100);
            }}
          />
          <span>a² + b²</span>
        </div>
      </div>
      <div className="proof-story">
        <h2 id="why-title">Why the areas match</h2>
        <p className="proof-caption" aria-live="polite">
          {atStart
            ? "The four hypotenuses form the gold square. At each corner the two acute angles add to 90°, leaving a right angle."
            : atEnd
              ? "The same four triangles now leave two squares. Their sides are " +
                a +
                " and " +
                b +
                ". The triangles only moved, so the uncovered area stayed the same."
              : "The outer square stays fixed. No triangle turns, stretches or overlaps another. Watch the space between them."}
        </p>
        <div className="proof-formula">
          {atEnd ? (
            <>
              {a * a} + {b * b} = {area}
            </>
          ) : (
            <>
              {side}² − 4 × {(a * b) / 2} = {area}
            </>
          )}
        </div>
        <div className="proof-sub">
          {atEnd
            ? "a² + b² = c²"
            : "Each triangle covers " + a + " × " + b + " ÷ 2 = " + (a * b) / 2}
        </div>
        <button className="dark full" onClick={toggle}>
          {playing ? (
            <>
              <Pause />
              Pause
            </>
          ) : atEnd ? (
            <>
              <Undo2 />
              Move back
            </>
          ) : (
            <>
              <MoveRight />
              {atStart ? "Move the triangles" : "Continue"}
            </>
          )}
        </button>
        <button className="proof-exit full" onClick={close}>
          Back to lesson
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}
