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
} from "lucide-react";
import { frames, Collector, decode } from "./pack";
import type { Lesson } from "./lesson";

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
export function Share({ code, title }: { code: string; title: string }) {
  const images = useMemo(() => frames(code).map(tile), [code]);
  const [index, set] = useState(0),
    [cycle, toggle] = useState(false);
  const n = images.length;
  useEffect(() => {
    if (!cycle) return;
    const id = setInterval(() => set((i) => (i + 1) % n), 1250);
    return () => clearInterval(id);
  }, [cycle, n]);
  return (
    <>
      <h2>Share lesson</h2>
      <p>
        {title} · {atob(code.split(".")[2]).length.toLocaleString()} compressed
        bytes
      </p>
      {n > 0 ? (
        <>
          <p>
            In Chalkloop, choose <b>Scan</b> on a second device. Collect{" "}
            <b>
              any {n - 1} of {n}
            </b>{" "}
            codes, in any order. Open the app once before going offline.
          </p>
          <img
            className="qr"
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
              <h2>{title}</h2>
              <p>
                Open Chalkloop → Scan. Hold one code at a time in view. Any{" "}
                {n - 1} of {n} work, even without internet once the app is
                loaded.
              </p>
              {images.map((url, i) => (
                <figure key={url}>
                  <img alt="" src={url} />
                  <figcaption>
                    {i + 1} / {n} · {code.split(".")[1]}
                  </figcaption>
                </figure>
              ))}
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
        {n > 0 && (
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
export function Scan({ open }: { open: (l: Lesson) => void }) {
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
        open(lesson);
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
        Scan one Chalkloop code at a time. You can skip any one code. Your
        current lesson stays in your library.
      </p>
      {active && <video ref={video} playsInline muted />}
      <strong role="status">{progress}</strong>
      <p role="status">{status}</p>
      <div className="row actions">
        <button
          className="dark"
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
          onClick={() => document.getElementById("files")?.click()}
        >
          <FolderOpen />
          Open file or image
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
            start(false);
            for (const file of files) {
              try {
                if (file.name.toLowerCase().endsWith(".loop")) {
                  if (file.size > 400100) throw Error();
                  open(decode((await file.text()).trim()));
                  return;
                }
                const bitmap = await createImageBitmap(file);
                const cv = document.createElement("canvas");
                const data =
                  read(cv, bitmap, bitmap.width, bitmap.height) ??
                  read(cv, bitmap, bitmap.width, bitmap.height, 0.85) ??
                  read(cv, bitmap, bitmap.width, bitmap.height, 1.35);
                bitmap.close();
                if (!data) throw Error();
                if (accept(data)) return;
              } catch {
                report(
                  "Could not read this file. Choose a .loop lesson or a clear image of one code.",
                );
              }
            }
          }}
        />
        {progress && (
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
