import { deflateSync, inflateSync, strToU8, strFromU8 } from "fflate";
import { validate, type Lesson } from "./lesson";
const MAX = 256000,
  WIDTH = 288;
// Detect accidental mixing and corruption. This is not sender authentication.
function checksum(bytes: Uint8Array) {
  let n = 0x811c9dc5;
  for (const x of bytes) n = Math.imul(n ^ x, 16777619);
  return (n >>> 0).toString(16).padStart(8, "0");
}
export function encode(lesson: Lesson) {
  const raw = strToU8(JSON.stringify(validate(lesson)));
  if (raw.length > MAX)
    throw Error("Lesson too large. Split it into shorter parts.");
  const compressed = deflateSync(raw, { level: 9 });
  return (
    "CL1." + checksum(compressed) + "." + btoa(strFromU8(compressed, true))
  );
}
export function decode(code: string) {
  const [v, id, b, extra] = code.split(".");
  if (v !== "CL1" || extra !== undefined || !b || b.length > 400000)
    throw Error("Not a Chalkloop file.");
  const packed = strToU8(atob(b), true);
  if (checksum(packed) !== id) throw Error("Damaged lesson. Try again.");
  const raw = inflateSync(packed, { out: new Uint8Array(MAX + 1) });
  if (raw.length > MAX) throw Error("Too large.");
  return validate(JSON.parse(strFromU8(raw)));
}
function xor(a: Uint8Array, b: Uint8Array) {
  b.forEach((v, i) => (a[i] ^= v));
  return a;
}
export function frames(code: string) {
  const [, id, b] = code.split("."),
    bytes = strToU8(atob(b), true);
  const n = Math.max(2, Math.ceil(bytes.length / WIDTH));
  if (n > 32) return [];
  const w = Math.ceil(bytes.length / n);
  const parts = Array.from({ length: n }, (_, i) => {
    const part = new Uint8Array(w);
    part.set(bytes.subarray(i * w, (i + 1) * w));
    return part;
  });
  const spare = new Uint8Array(w);
  for (const p of parts) xor(spare, p);
  return [...parts, spare].map((p, i) =>
    ["CQ1", id, bytes.length, n, i, checksum(p), btoa(strFromU8(p, true))].join(
      ".",
    ),
  );
}
export class Collector {
  key = "";
  parts = new Map<number, Uint8Array>();
  need = 0;
  add(data: string) {
    const [v, id, l, k, j, check, b, extra] = data.split("."),
      len = Number(l),
      n = Number(k),
      idx = Number(j),
      w = Math.ceil(len / n);
    if (
      v !== "CQ1" ||
      !/^[0-9a-f]{8}$/.test(id) ||
      extra !== undefined ||
      ![len, n, idx].every(Number.isInteger) ||
      n < 2 ||
      n > 32 ||
      idx < 0 ||
      idx > n ||
      len < 1 ||
      w > WIDTH ||
      !b ||
      b.length > 384
    )
      throw Error("Expected a Chalkloop QR code.");
    const part = strToU8(atob(b), true);
    if (part.length !== w || checksum(part) !== check)
      throw Error("Incomplete code.");
    const key = [id, len, n].join(".");
    if (this.key && this.key !== key)
      throw Error("Different lesson. Reset to start over.");
    this.key = key;
    this.need = n;
    this.parts.set(idx, part);
    if (this.parts.size < n) return;
    const all = new Uint8Array(w * n);
    const recovered = new Uint8Array(w);
    if (this.parts.has(n))
      for (const p of this.parts.values()) xor(recovered, p);
    for (let i = 0; i < n; i++) all.set(this.parts.get(i) ?? recovered, i * w);
    return decode("CL1." + id + "." + btoa(strFromU8(all.slice(0, len), true)));
  }
}
