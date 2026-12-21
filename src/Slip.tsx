import { choiceX, idX, helpX, helpY, rowY, type Reading, blank } from "./slips";
import { letters, type Topic } from "./topics";
import Reader from "./slips.worker?worker&inline";
import { createPortal } from "react-dom";

export function Slip({ id, marks = [] }: { id: number; marks?: number[] }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 260"
      width="400"
      height="260"
      aria-hidden="true"
      fontFamily="Arial, sans-serif"
      fontWeight="bold"
    >
      <rect width="400" height="260" fill="black" />
      <rect x="8" y="8" width="384" height="244" fill="white" />
      <rect x="20" y="20" width="24" height="24" />
      <text x="56" y="40" fontSize="22">
        Chalkloop
      </text>
      <text x="345" y="41" textAnchor="end" fontSize="23">
        Slip {id + 1}
      </text>
      {choiceX.map((x, i) => (
        <text key={x} y="72" x={x} fontSize="22" textAnchor="middle">
          {letters[i]}
        </text>
      ))}
      {rowY.map((y, j) => (
        <g key={j}>
          <text x="36" y={y + 9} fontSize="26">
            {j + 1}
          </text>
          {choiceX.map((x, i) => (
            <circle
              key={x}
              cx={x}
              cy={y}
              r="20"
              fill="white"
              stroke="black"
              strokeWidth="2"
            />
          ))}
          {marks[j] >= 0 && (
            <ellipse
              cx={choiceX[marks[j]] + (id % 3) - 1}
              cy={y + 1}
              rx="17"
              ry="16"
              fill="#2e3544"
            />
          )}
        </g>
      ))}
      <text x="313" y="235" fontSize="19">
        H
      </text>
      <circle
        cx={helpX}
        cy={helpY}
        r="14"
        stroke="black"
        strokeWidth="2"
        fill="white"
      />
      {marks[2] === 1 && <circle cx={helpX} cy={helpY} r="12" fill="#2e3544" />}
      <rect x={idX[id] - 9} y="219" width="18" height="18" />
    </svg>
  );
}

export function PrintBatch({ topic: t }: { topic: Topic }) {
  return createPortal(
    <article className="batch-print">
      <h1>Chalkloop · {t.name}</h1>
      {t.checks.map((q, i) => (
        <section key={i}>
          <b>
            {i + 1}. {q.question}
          </b>
          <div>
            {q.options.map((x, j) => (
              <span key={j}>
                {letters[j]} · {x}
              </span>
            ))}
          </div>
        </section>
      ))}
      <p>
        Keep the same slip. Fill one circle per row in dark pencil. After row 2,
        fill H if you want help, even if you think you got it right. Keep all
        four edges intact.
      </p>
      <div>
        {idX.map((_, i) => (
          <div key={i}>
            <Slip id={i} />
          </div>
        ))}
      </div>
    </article>,
    document.body,
  );
}

export function sampleMarks(topic: Topic, round: number, id: number) {
  const [a, b] = topic.checks;
  const wrong =
      topic.name === "Right triangles" && a.key === 2 ? 1 : (a.key + 1) % 4,
    other = [0, 1, 2, 3].find((x) => x !== wrong && x !== a.key)!;
  return [
    [wrong, a.key, wrong, other, wrong, a.key][id],
    round
      ? [b.key, (b.key + 2) % 4, b.key, (b.key + 1) % 4, b.key, b.key][id]
      : blank,
    round && (id === 0 || id === 3) ? 1 : blank,
  ];
}

// The sample passes through the same JPEG decoder, optical reader and review
// as a photo. The example marks are used only to draw the paper.
export async function samplePhoto(nodes: NodeListOf<SVGSVGElement>) {
  const canvas = document.createElement("canvas");
  canvas.width = 1090;
  canvas.height = 1110;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#b9ad99";
  ctx.fillRect(0, 0, 1090, 1110);
  for (const [id, node] of Array.from(nodes).entries()) {
    const image = new Image();
    image.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(node));
    await image.decode();
    ctx.save();
    ctx.translate(274 + (id % 2) * 540, 185 + Math.floor(id / 2) * 370);
    ctx.rotate([-0.034, 0.053, 0.039, -0.038, -0.048, 0.028][id]);
    ctx.fillStyle = "white";
    ctx.shadowColor = "#30292066";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    ctx.fillRect(-248, -166, 496, 332);
    ctx.shadowColor = "transparent";
    ctx.drawImage(image, -230, -149, 460, 298);
    ctx.restore();
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject()),
      "image/jpeg",
      0.89,
    ),
  );
}
export async function scanPhoto(file: Blob) {
  const im = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  // Enlarge small previews before sampling the alignment marks. Never
  // increase the dimensions of a full-resolution phone photo.
  const edge = Math.max(im.width, im.height);
  const scale =
    edge < 700 ? Math.min(2, 1024 / edge) : Math.min(1, 1750 / edge);
  canvas.width = Math.round(im.width * scale);
  canvas.height = Math.round(im.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  try {
    ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
  } finally {
    im.close();
  }
  const pix = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const worker = new Reader();
  try {
    const readings = await new Promise<Reading[]>((resolve, reject) => {
      worker.onmessage = (e) => resolve(e.data);
      worker.onerror = reject;
      worker.postMessage(pix, [pix.data.buffer]);
    });
    return { readings, canvas };
  } finally {
    worker.terminate();
  }
}
