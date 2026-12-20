import { memo, type PointerEvent } from "react";
import type { Mark } from "./lesson";
export const colors = ["#fff", "#ffe94e", "#a0f9d0", "#ff9987", "#093b2e"];
export const Ink = memo(function Ink({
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
});
