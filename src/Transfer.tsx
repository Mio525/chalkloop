import { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import QR from "qrcode";
import jsQR from "jsqr";
import {
  Printer,
  Download,
  Camera,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ScanLine,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { frames, Collector, decode, encode } from "./pack";
import { sheetCodes } from "./sheet";
import type { Lesson } from "./lesson";

// Allow progress and cancel controls to paint between CPU-heavy QR operations.
const nextPaint = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0)),
  );

function tile(data: string) {
  const m = QR.create(data, { errorCorrectionLevel: "M" }).modules;
  const cv = document.createElement("canvas");
  cv.width = cv.height = (m.size + 8) * 10;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = "black";
  for (let r = 0; r < m.size; r++)
    for (let c = 0; c < m.size; c++)
      if (m.get(r, c)) ctx.fillRect((c + 4) * 10, (r + 4) * 10, 10, 10);
  return cv.toDataURL();
}
function Recovery({
  images,
  original,
  back,
  replay,
}: {
  images: string[];
  original: string;
  back: () => void;
  replay: (lesson: Lesson) => void;
}) {
  const [hidden, hide] = useState([0]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Lesson>();
  const [error, setError] = useState("");
  const preparing = images.some((src) => !src);
  const need = images.length - 1;
  const available = images.length - hidden.length;
  async function recover() {
    setBusy(true);
    setError("");
    const collector = new Collector();
    const canvas = document.createElement("canvas");
    try {
      for (const [i, url] of images.entries()) {
        if (hidden.includes(i)) continue;
        const img = new Image();
        img.src = url;
        await img.decode();
        await nextPaint();
        const data =
          read(canvas, img, img.naturalWidth, img.naturalHeight, 0.5) ??
          read(canvas, img, img.naturalWidth, img.naturalHeight);
        if (!data) throw Error("Could not read code " + (i + 1) + ".");
        const lesson = collector.add(data);
        if (lesson) {
          if (encode(lesson) !== original)
            throw Error("The recovered bytes differ from the original.");
          setResult(lesson);
          return;
        }
      }
      throw Error("Not enough codes to reconstruct this lesson.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Recovery failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2>A lesson on paper</h2>
      <p>
        These codes carry the lesson itself. Tap one to cover or uncover it,
        then recover the lesson from the visible codes offline.
      </p>
      <div className="proof-grid">
        {images.map((src, i) => (
          <button
            key={i}
            disabled={busy || preparing}
            className="proof-code"
            aria-label={
              (hidden.includes(i) ? "Restore" : "Hide") +
              " code " +
              (i + 1) +
              " · " +
              (hidden.includes(i) ? "Hidden" : i === need ? "Spare" : "Data")
            }
            onClick={() => {
              setResult(undefined);
              setError("");
              hide(
                hidden.includes(i)
                  ? hidden.filter((k) => k !== i)
                  : [...hidden, i],
              );
            }}
          >
            {hidden.includes(i) ? (
              <div>
                <EyeOff />
              </div>
            ) : !src ? (
              <div aria-hidden="true" />
            ) : (
              <img alt="" src={src} />
            )}
            {i + 1} ·{" "}
            {hidden.includes(i) ? "Hidden" : i === need ? "Spare" : "Data"}
          </button>
        ))}
      </div>
      <div role="status" className="proof-status">
        {result ? (
          <>
            <strong>
              <CheckCircle2 /> Exact match
            </strong>
            <p>
              {result.title} · {result.steps.length} steps ·{" "}
              {result.triangle
                ? "Interactive triangle"
                : result.steps.reduce((sum, s) => sum + s.marks.length, 0) +
                  " marks"}
            </p>
            <p>
              {hidden.length && hidden[0] !== need
                ? "The visible codes rebuilt code " + (hidden[0] + 1) + "."
                : "All data blocks were present."}{" "}
              The compressed bytes match the original.
            </p>
          </>
        ) : (
          <>
            <strong>
              {available} visible · {need} needed
            </strong>
            <p>
              {preparing
                ? "Preparing the codes on this device…"
                : available < need
                  ? "Restore " +
                    (need - available) +
                    " more to recover the lesson. The spare can replace one missing block."
                  : busy
                    ? "Decoding the visible images…"
                    : error ||
                      (hidden.length === 0
                        ? "Hide one code to test the spare."
                        : hidden[0] === need
                          ? "All the data codes are visible. You can recover the lesson without the spare."
                          : "One code is missing. The spare has enough information to rebuild it.")}
            </p>
          </>
        )}
      </div>
      <div className="row actions">
        <button disabled={busy} className="outline" onClick={back}>
          Back to sharing
        </button>
        {result ? (
          <button className="dark" onClick={() => replay(result)}>
            <Play />
            Replay copy
          </button>
        ) : (
          <button
            className="dark"
            disabled={busy || preparing || available < need}
            onClick={recover}
          >
            Recover lesson
          </button>
        )}
      </div>
    </>
  );
}
export function Share({
  initialTest,
  code,
  title,
  replay,
}: {
  initialTest: boolean;
  code: string;
  title: string;
  replay: (l: Lesson) => void;
}) {
  const [test, setTest] = useState(initialTest);
  const packets = useMemo(() => frames(code), [code]);
  const [images, setImages] = useState<string[]>([]);
  const [failed, fail] = useState(false);
  useEffect(() => {
    let canceled = false;
    async function generate() {
      const produced: string[] = [];
      for (const packet of packets) {
        await nextPaint();
        if (canceled) return;
        produced.push(tile(packet));
        setImages([...produced]);
      }
    }
    generate().catch(() => {
      if (!canceled) fail(true);
    });
    return () => {
      canceled = true;
    };
  }, [packets]);
  const [index, set] = useState(0),
    [cycle, toggle] = useState(false);
  const n = images.length;
  useEffect(() => {
    if (!cycle) return;
    const id = setInterval(() => set((i) => (i + 1) % n), 1250);
    return () => clearInterval(id);
  }, [cycle, n]);
  if (test && packets.length && !failed)
    return (
      <Recovery
        images={packets.map((_, i) => images[i] ?? "")}
        original={code}
        replay={replay}
        back={() => setTest(false)}
      />
    );
  if (!failed && images.length < packets.length)
    return (
      <>
        <h2>Share lesson</h2>
        <p role="status">Preparing {packets.length} codes on this device…</p>
        <progress
          aria-label="Codes prepared"
          style={{ width: "100%" }}
          max={packets.length}
          value={images.length}
        />
      </>
    );
  return (
    <>
      <h2>Share lesson</h2>
      <p>
        {title} · {atob(code.split(".")[2]).length.toLocaleString()} compressed
        bytes
      </p>
      {failed ? (
        <p role="alert">
          Could not create the codes. You can still save the lesson file.
        </p>
      ) : n > 0 ? (
        <>
          <p>
            In Chalkloop, choose <b>Scan</b> on a second device. Collect{" "}
            <b>
              any {n - 1} of {n}
            </b>{" "}
            codes, in any order. Open the app once before going offline.
          </p>
          <button
            className="proof-link"
            onClick={() => {
              toggle(false);
              setTest(true);
            }}
          >
            <ScanLine />
            Test a missing code
          </button>
          <img
            className="qr"
            width="500"
            height="500"
            alt={"Lesson code " + (index + 1)}
            src={images[index]}
          />
          <div className="row center">
            <button
              aria-label="Previous code"
              onClick={() => {
                toggle(false);
                set((index + n - 1) % n);
              }}
            >
              <ChevronLeft />
            </button>
            <strong>
              {index + 1} / {n}
            </strong>
            <button
              aria-label="Next code"
              onClick={() => {
                toggle(false);
                set((index + 1) % n);
              }}
            >
              <ChevronRight />
            </button>
            <button className="dark" onClick={() => toggle(!cycle)}>
              {cycle ? (
                <>
                  <Pause />
                  Pause
                </>
              ) : (
                <>
                  <Play />
                  Cycle codes
                </>
              )}
            </button>
          </div>
          {createPortal(
            <div className={n > 4 ? "paper compact" : "paper"}>
              <h1>Chalkloop</h1>
              <div className="web-address">mio525.github.io/chalkloop/</div>
              <h2>{title}</h2>
              <p>
                Load Chalkloop before going offline. Choose Scan to open a photo
                of this page or scan one code at a time. Collect any{" "}
                <b>
                  {n - 1} of {n}
                </b>{" "}
                to replay the lesson.
              </p>
              {images.map((url, i) => (
                <figure key={url}>
                  <img alt="" src={url} />
                  <figcaption>
                    Code {i + 1} of {n} · {i === n - 1 ? "Spare" : "Data"}
                  </figcaption>
                </figure>
              ))}
              {n === 3 && (
                <div className="print-prompt">
                  <strong>Try it with one missing.</strong>
                  <p>
                    Cover the first square. Scan the other two. Can you still
                    recover every step?
                  </p>
                  <p>Lesson ID · {code.split(".")[1]}</p>
                </div>
              )}
            </div>,
            document.body,
          )}
        </>
      ) : (
        <p>
          This lesson is too large for the QR strip. Send the lesson file or
          split it into parts.
        </p>
      )}
      <div className="row actions">
        {n > 0 && !failed && (
          <button
            className="outline"
            onClick={() => {
              toggle(false);
              window.print();
            }}
          >
            <Printer />
            Print codes
          </button>
        )}
        <a
          className="outline"
          download="lesson.loop"
          href={"data:text/plain;charset=utf-8," + encodeURIComponent(code)}
        >
          <Download />
          Save file
        </a>
      </div>
    </>
  );
}
function read(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  w: number,
  h: number,
  scale = 1,
) {
  const ratio = Math.min(scale, (1152 * scale) / Math.max(w, h));
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return jsQR(
    ctx.getImageData(0, 0, canvas.width, canvas.height).data,
    canvas.width,
    canvas.height,
    { inversionAttempts: "dontInvert" },
  )?.data;
}
export function Scan({ open }: { open: (l: Lesson, message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const canceled = useRef(false);
  useEffect(() => {
    canceled.current = false;
    return () => {
      canceled.current = true;
    };
  }, []);
  const video = useRef<HTMLVideoElement>(null),
    collector = useRef(new Collector());
  const [active, start] = useState(false),
    [status, report] = useState(""),
    [progress, setProgress] = useState("");
  function accept(data: string) {
    try {
      const c = collector.current,
        lesson = c.add(data);
      if (lesson) {
        start(false);
        open(
          lesson,
          "Recovered from " + c.need + " of " + (c.need + 1) + " codes",
        );
        return true;
      }
      setProgress(c.parts.size + " of " + c.need + " collected");
      report("Ready for a different code.");
    } catch (e) {
      report(e instanceof Error ? e.message : "Could not read code.");
    }
    return false;
  }
  const receive = useRef(accept);
  useEffect(() => {
    receive.current = accept;
  });
  useEffect(() => {
    if (!active) return;
    let stream: MediaStream | undefined,
      done = false,
      timer = 0;
    const cv = document.createElement("canvas"),
      v = video.current!;
    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
      clearTimeout(timer);
    }
    async function run() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
          },
        });
        if (done) {
          stop();
          return;
        }
        v.srcObject = stream;
        await v.play();
        function tick() {
          if (done) return;
          if (v.readyState >= 2) {
            const data = read(
              cv,
              v,
              v.videoWidth,
              v.videoHeight,
              v.currentTime % 1 < 0.65 ? 1 : 0.8,
            );
            if (data && receive.current(data)) {
              stop();
              return;
            }
          }
          timer = window.setTimeout(tick, 180);
        }
        tick();
      } catch {
        if (!done) {
          start(false);
          report(
            "Camera unavailable. Check permission and HTTPS, or open a saved code image or lesson file.",
          );
        }
      }
    }
    run();
    return () => {
      done = true;
      stop();
    };
  }, [active]);
  return (
    <>
      <h2>Receive a lesson</h2>
      <p>
        Scan one code at a time, or open a clear photo of the whole sheet. You
        can skip any one code.
      </p>
      {active && <video ref={video} playsInline muted />}
      <strong role="status">{progress}</strong>
      <p role="status">{status}</p>
      <div className="row actions">
        <button
          className="dark"
          disabled={busy}
          onClick={() => {
            report("");
            start(!active);
          }}
        >
          <Camera />
          {active ? "Stop camera" : "Start camera"}
        </button>
        <button
          className="outline"
          disabled={busy}
          onClick={() => document.getElementById("files")?.click()}
        >
          <FolderOpen />
          {busy ? "Reading…" : "Open file or image"}
        </button>
        <input
          hidden
          id="files"
          type="file"
          multiple
          accept=".loop,image/*"
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (!files.length) return;
            start(false);
            setBusy(true);
            report("Reading on this device…");
            try {
              for (const file of files) {
                if (canceled.current) return;
                try {
                  if (file.name.toLowerCase().endsWith(".loop")) {
                    if (file.size > 400100) throw Error();
                    const lesson = decode((await file.text()).trim());
                    if (!canceled.current) open(lesson, "Lesson file opened");
                    return;
                  }
                  const bitmap = await createImageBitmap(file);
                  try {
                    if (canceled.current) return;
                    let found = false;
                    for (const code of sheetCodes(bitmap)) {
                      found = true;
                      if (accept(code)) return;
                    }
                    if (found) continue;
                    const cv = document.createElement("canvas");
                    const data =
                      read(cv, bitmap, bitmap.width, bitmap.height) ??
                      read(cv, bitmap, bitmap.width, bitmap.height, 0.85) ??
                      read(cv, bitmap, bitmap.width, bitmap.height, 1.35);
                    if (!data) throw Error();
                    if (accept(data)) return;
                  } finally {
                    bitmap.close();
                  }
                } catch {
                  report(
                    "Could not read this file. Try a .loop file or a closer photo of one code.",
                  );
                }
              }
            } finally {
              if (!canceled.current) setBusy(false);
            }
          }}
        />
        {progress && !busy && (
          <button
            onClick={() => {
              collector.current = new Collector();
              report("");
              setProgress("");
            }}
          >
            Reset scan
          </button>
        )}
      </div>
    </>
  );
}
