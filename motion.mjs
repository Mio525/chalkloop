// Project rotating sheets onto the SVG plane. The solver stays out of the app.
import { Matrix4, Quaternion, Vector3, Euler } from "three";
import { spring } from "remotion";
import { writeFileSync } from "node:fs";
const clean = (n) => +n.toFixed(4);
function flight(name, angles, offset) {
  const start = new Quaternion().setFromEuler(new Euler(...angles)),
    end = new Quaternion();
  const keys = [];
  for (let frame = 0; frame <= 54; frame += 3) {
    const u =
      frame === 54
        ? 1
        : spring({
            fps: 60,
            frame,
            config: { mass: 1, stiffness: 138, damping: 17 },
          });
    const pos = new Vector3(...offset).multiplyScalar(1 - u);
    const q = start.clone().slerp(end, u);
    const scale = new Vector3().setScalar(1 + pos.z / 1100);
    const m = new Matrix4().compose(pos, q, scale).elements;
    // Orthographic projection of the sheet's local axes and origin.
    const css = [m[0], m[1], m[4], m[5], m[12], m[13]].map(clean);
    keys.push(
      `  ${clean((frame * 100) / 54)}% { transform: matrix(${css.join(",")}) }`,
    );
  }
  return `@keyframes ${name} {\n${keys.join("\n")}\n}`;
}
writeFileSync(
  "src/lift.css",
  [
    flight("lift-front", [-0.88, 0.34, 0.25], [12, 118, -130]),
    flight("lift-back", [0.54, -0.43, -0.5], [-38, 86, -170]),
    flight("lift-pencil", [0.32, 0.27, -0.92], [80, -110, -60]),
  ].join("\n") + "\n",
);
