import Codec from "./codec.worker?worker&inline";
import { Collector, encode } from "./pack";

let worker: Worker | undefined,
  serial = 0;
const jobs = new Map<
  number,
  { resolve: (r: string | undefined) => void; reject: (err: Error) => void }
>();

function submit(
  payload:
    | string
    | { image: string }
    | { pixels: Uint8ClampedArray; width: number; height: number },
) {
  return new Promise<string | undefined>((resolve, reject) => {
    if (!worker) {
      worker = new Codec();
      worker.onmessage = ({ data: { id, result, error, matrix } }) => {
        const job = jobs.get(id);
        if (matrix) {
          const cv = document.createElement("canvas");
          cv.width = cv.height = (matrix.size + 8) * 8;
          const ctx = cv.getContext("2d")!;
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.fillStyle = "black";
          for (let i = 0; i < matrix.data.length; i++)
            if (matrix.data[i])
              ctx.fillRect(
                ((i % matrix.size) + 4) * 8,
                (Math.floor(i / matrix.size) + 4) * 8,
                8,
                8,
              );
          job?.resolve(cv.toDataURL());
        } else if (error) job?.reject(Error("Could not process this code."));
        else job?.resolve(result);
        jobs.delete(id);
      };
      worker.onerror = () => {
        worker?.terminate();
        worker = undefined;
        for (const job of jobs.values())
          job.reject(
            Error("QR tools unavailable. Use the lesson file instead."),
          );
        jobs.clear();
      };
    }
    const id = ++serial;
    worker.postMessage(
      { id, payload },
      typeof payload === "string" || "image" in payload
        ? []
        : [payload.pixels.buffer],
    );
    jobs.set(id, { resolve, reject });
  });
}

// Reuse the last strip between Paper and Share. Bound memory even on long lessons.
const recent = new Map<string, Promise<string>>();
export function tile(packet: string) {
  let job = recent.get(packet);
  if (!job) {
    job = submit(packet)
      .then((src) => {
        if (!src) throw Error("Could not draw a code.");
        return src;
      })
      .catch((e) => {
        recent.delete(packet);
        throw e;
      });
    if (recent.size >= 6) recent.delete(recent.keys().next().value!);
    recent.set(packet, job);
  }
  return job;
}

export const decodePixels = ({ data: pixels, width, height }: ImageData) =>
  submit({ pixels, width, height });
export function read(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  w: number,
  h: number,
  scale = 1,
) {
  const ratio = Math.min(scale, (1152 * scale) / Math.max(w, h));
  canvas.width = Math.max(1, Math.round(w * ratio));
  canvas.height = Math.max(1, Math.round(h * ratio));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return decodePixels(ctx.getImageData(0, 0, canvas.width, canvas.height));
}

// Always decode the remaining pixels. Never infer a missing code from the cache.
export async function restore(images: string[], original: string) {
  const collector = new Collector();
  const canvas = document.createElement("canvas");
  for (const url of images) {
    let data: string | undefined;
    if (
      typeof OffscreenCanvas !== "undefined" &&
      typeof createImageBitmap === "function"
    )
      data = await submit({ image: url }).catch(() => undefined);
    if (!data) {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scan = (scale: number) =>
        read(canvas, img, img.naturalWidth, img.naturalHeight, scale);
      data = (await scan(0.4)) ?? (await scan(1));
    }
    if (!data) throw Error("Could not read this code. Try again.");
    const lesson = collector.add(data);
    if (lesson) {
      if (encode(lesson) !== original)
        throw Error("The recovered bytes differ from the original.");
      return lesson;
    }
  }
  throw Error("Not enough codes to reconstruct this lesson.");
}
