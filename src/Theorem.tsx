import { memo } from "react";
import { RotateCcw } from "lucide-react";
const cyan = "#3ce9dc",
  violet = "#cfadff",
  gold = "#ffcb41";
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
    <g opacity={ramp(t * 3)} fill={color}>
      <g
        transform={`translate(${x} ${y}) rotate(${angle}) scale(1 ${ramp(t * 1.5)})`}
        stroke={color}
      >
        <rect width={side} height={side} fillOpacity=".21" strokeWidth="3.6" />
        <path d={d} opacity=".72" strokeWidth="1.8" fill="none" />
      </g>
      <text
        x={cx}
        y={cy}
        dy=".34em"
        opacity={ramp(3 * t - 2)}
        fontSize={Math.min(67, side * 0.57)}
        stroke="#0b1424"
        strokeWidth="8"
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
    c = Math.sqrt(area),
    unit = Math.min(457 / (a + 2 * b), 455 / (2 * a + b));
  const x = 267 - (b * unit) / 2,
    y = 255 + (a * unit) / 2;
  const left = x - a * unit,
    top = y - a * unit,
    right = x + b * unit;
  const corner = Math.min(22, 0.26 * (y - top), 0.26 * (right - x));
  const t = stage > 1 ? 1 : stage === 1 ? time : 0;
  const u = stage > 0 ? 1 : time;
  const answer = Number(c.toFixed(2));
  const reveal = stage === 2 ? time : stage > 2 ? 1 : 0;
  const centers = [570, 654, 742, 829, 915];
  return (
    <g className="math" textAnchor="middle" fill="#f7f9ff" pointerEvents="none">
      {t > 0 && (
        <>
          <Square
            x={left}
            y={top}
            length={a}
            angle={0}
            unit={unit}
            t={ramp(t * 3.5)}
            color={cyan}
          />
          <Square
            x={x}
            y={y}
            length={b}
            angle={0}
            unit={unit}
            t={ramp((t - 0.18) * 3.5)}
            color={violet}
          />
          <Square
            x={x}
            y={top}
            length={c}
            angle={(-Math.atan2(b, a) * 180) / Math.PI}
            unit={unit}
            t={ramp((t - 0.41) * 3.5)}
            color={gold}
          />
        </>
      )}
      <path
        d={`M${x} ${top}V${y}H${right}Z`}
        pathLength="1"
        strokeDasharray={u < 1 ? ramp(u * 1.4) + " 1" : undefined}
        fill="#101c32"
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
        <text x={x - 58} y={(top + y) / 2 + 13} fill={cyan}>
          a = {a}
        </text>
        <text x={(x + right) / 2} y={y + 54} fill={violet}>
          b = {b}
        </text>
        <text x={(x + right) / 2 + 30} y={(y + top) / 2 - 14} fill={gold}>
          c
        </text>
      </g>
      <g opacity={ramp(u * 4 - 3)} fontSize="86">
        {["a", "+", "b", "=", "c"].map((label, i) => (
          <text
            key={i}
            x={centers[i] - (i % 2 === 0 ? 11 : 0)}
            y={215}
            fill={[cyan, "white", violet, "white", gold][i]}
          >
            {label}
            {i % 2 === 0 && (
              <tspan fontSize="46" dy="-35" fill="#fff">
                2
              </tspan>
            )}
          </text>
        ))}
      </g>
      <g opacity={ramp((t - 0.68) * 3.2)} fontSize={area > 99 ? 55 : 70}>
        {[a * a, "+", b * b, "=", area].map((v, i) => (
          <text
            key={i}
            x={centers[i]}
            y={320}
            fill={[cyan, "white", violet, "white", gold][i]}
          >
            {v}
          </text>
        ))}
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
          <em>{i ? "b" : "a"}</em>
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
