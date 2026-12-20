import { memo, useState } from "react";
import { RotateCcw } from "lucide-react";
export const sky = "#91d7ff",
  peach = "#ffa98c",
  gold = "#ffdb78";

function geometry(a: number, b: number) {
  const c = Math.hypot(a, b);
  const unit = Math.min(457 / (a + 2 * b), 455 / (2 * a + b));
  const x = 267 - (b * unit) / 2,
    y = 255 + (a * unit) / 2;
  const left = x - a * unit,
    top = y - a * unit,
    right = x + b * unit;
  const squares = [
    { x: left, y: top, length: a, angle: 0, color: sky },
    { x, y, length: b, angle: 0, color: peach },
    {
      x,
      y: top,
      length: c,
      angle: (-Math.atan2(b, a) * 180) / Math.PI,
      color: gold,
    },
  ];
  return { unit, x, y, top, right, squares };
}

export function ExploreAreas({ sides: [a, b] }: { sides: [number, number] }) {
  const [active, select] = useState(-1);
  const { squares, unit } = geometry(a, b);
  const values = [a * a, b * b, a * a + b * b];
  const factors = [a + " × " + a, b + " × " + b, a * a + " + " + b * b];
  const letters = ["a", "b", "c"];
  return (
    <div
      className="explore"
      onKeyDown={(e) => {
        if (e.key === "Escape" && active >= 0) {
          e.stopPropagation();
          select(-1);
        }
      }}
    >
      {squares.map(({ x, y, length, angle }, i) => (
        <button
          key={i}
          aria-label={
            "Explore square " + letters[i] + ", " + values[i] + " square units"
          }
          aria-pressed={i === active}
          style={{
            left: x / 10 + "%",
            top: y / 10 + "cqw",
            width: (length * unit) / 10 + "%",
            transform: "rotate(" + angle + "deg)",
          }}
          onClick={() => select(i === active ? -1 : i)}
        />
      ))}
      <div role="status" className="reading">
        {active >= 0 && (
          <div key={active} style={{ color: squares[active].color }}>
            <span>Area on {letters[active]}</span>
            <strong>
              {factors[active]} = {values[active]}
            </strong>
            <span>{values[active]} square units</span>
          </div>
        )}
      </div>
    </div>
  );
}
const ramp = (t: number) => Math.min(1, Math.max(0, t));
function Square({
  x,
  y,
  angle,
  length,
  unit,
  t,
  color,
}: {
  x: number;
  y: number;
  angle: number;
  length: number;
  unit: number;
  t: number;
  color: string;
}) {
  const side = length * unit;
  const rad = (angle * Math.PI) / 180;
  const cx = x + (side * (Math.cos(rad) - Math.sin(rad))) / 2,
    cy = y + (side * (Math.cos(rad) + Math.sin(rad))) / 2;
  const divisions = Array.from(
    { length: Math.ceil(length - 1e-8) - 1 },
    (_, i) => (i + 1) * unit,
  );
  const d = divisions.map((n) => `M${n},0V${side}M0,${n}H${side}`).join("");
  return (
    <g className="tile" opacity={ramp(t * 3)} fill={color}>
      <g
        transform={`translate(${x} ${y}) rotate(${angle}) scale(1 ${ramp(t * 1.5)})`}
        stroke={color}
      >
        <rect width={side} height={side} fillOpacity=".93" strokeWidth="3.6" />
        <path
          d={d}
          stroke="#0e3531"
          opacity=".46"
          strokeWidth="1.85"
          fill="none"
        />
      </g>
      <text
        x={cx}
        y={cy}
        dy=".34em"
        opacity={ramp(3 * t - 2)}
        fontSize={Math.min(78, side * 0.65)}
        fill="#0b2926"
        stroke={color}
        strokeWidth="12"
        paintOrder="stroke"
        strokeLinejoin="round"
      >
        {Math.round(length * length)}
      </text>
    </g>
  );
}
export const Theorem = memo(function Theorem({
  sides: [a, b],
  stage,
  time,
}: {
  sides: [number, number];
  stage: number;
  time: number;
}) {
  const area = a * a + b * b,
    c = Math.sqrt(area);
  const { x, y, unit, top, right, squares } = geometry(a, b);
  const corner = Math.min(22, 0.26 * (y - top), 0.26 * (right - x));
  const t = stage > 1 ? 1 : stage === 1 ? time : 0;
  const u = stage > 0 ? 1 : time;
  const answer = Number(c.toFixed(2));
  const reveal = stage === 2 ? time : stage > 2 ? 1 : 0;
  const centers = [570, 654, 742, 829, 915];
  return (
    <g className="math" textAnchor="middle" fill="#f7f9ff" pointerEvents="none">
      {t > 0 &&
        squares.map((sq, i) => (
          <Square
            key={i}
            {...sq}
            unit={unit}
            t={ramp((t - [0, 0.18, 0.41][i]) * 3.5)}
          />
        ))}
      <path
        d={`M${x} ${top}V${y}H${right}Z`}
        pathLength="1"
        strokeDasharray={u < 1 ? ramp(u * 1.4) + " 1" : undefined}
        fill="#10352f"
        fillOpacity={u}
        stroke="white"
        strokeWidth="4.4"
        strokeLinejoin="round"
      />
      <path
        d={`M${x} ${y - corner}h${corner}v${corner}`}
        fill="none"
        stroke="white"
        strokeWidth="3"
        opacity={ramp(u * 4 - 2)}
      />
      <g opacity={ramp(u * 4 - 2) * (1 - ramp(t * 6))} fontSize="43">
        <text x={x - 58} y={(top + y) / 2 + 13} fill={sky}>
          a = {a}
        </text>
        <text x={(x + right) / 2} y={y + 54} fill={peach}>
          b = {b}
        </text>
        <text x={(x + right) / 2 + 30} y={(y + top) / 2 - 14} fill={gold}>
          c
        </text>
      </g>
      <g className="formula">
        <g opacity={ramp(u * 4 - 3)} fontSize="98">
          {["a", "+", "b", "=", "c"].map((label, i) => (
            <text
              key={i}
              x={centers[i] - (i % 2 === 0 ? 11 : 0)}
              y={207}
              fill={[sky, "white", peach, "white", gold][i]}
            >
              {label}
              {i % 2 === 0 && (
                <tspan fontSize="51" dy="-40">
                  2
                </tspan>
              )}
            </text>
          ))}
        </g>
        <g opacity={ramp((t - 0.68) * 3.2)} fontSize={area > 99 ? 57 : 74}>
          {[a * a, "+", b * b, "=", area].map((v, i) => (
            <text
              key={i}
              x={centers[i]}
              y={312}
              fill={[sky, "white", peach, "white", gold][i]}
            >
              {v}
            </text>
          ))}
        </g>
      </g>
      {reveal > 0 && (
        <text
          x={749}
          y={423}
          fill={gold}
          opacity={ramp(reveal * 2)}
          fontSize="51"
        >
          c = √{area} {Number.isInteger(c) ? "=" : "≈"} {answer}
        </text>
      )}
    </g>
  );
});
export function Dimensions({
  sides,
  change,
}: {
  sides: [number, number];
  change: (a: number, b: number) => void;
}) {
  return (
    <div className="dimensions row">
      {sides.map((value, i) => (
        <label key={i}>
          <em>{i ? "b" : "a"}</em> <span>=</span>
          <output>{value}</output>
          <input
            type="range"
            min={2}
            max={9}
            style={
              {
                "--progress": ((value - 2) * 100) / 7 + "%",
              } as React.CSSProperties
            }
            aria-label={"Side " + (i ? "b" : "a")}
            value={value}
            onChange={(e) =>
              change(
                i ? sides[0] : +e.target.value,
                i ? +e.target.value : sides[1],
              )
            }
          />
        </label>
      ))}
      <button aria-label="Reset sides" onClick={() => change(3, 4)}>
        <RotateCcw />
        <span>Reset</span>
      </button>
    </div>
  );
}
