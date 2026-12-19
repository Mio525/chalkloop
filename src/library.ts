import { sample, validate, type Lesson } from "./lesson";
import { encode } from "./pack";

export const libraryKey = "chalkloop.v1";
export type Book = { lessons: Lesson[]; current: number; ids: string[] };

export function newId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
    n.toString(16).padStart(8, "0"),
  ).join("");
}
export function loadBook(raw: string | null): Book {
  if (!raw)
    return {
      lessons: [sample],
      current: 0,
      ids: ["example-triangle"],
    };
  const b = JSON.parse(raw);
  if (
    !Array.isArray(b.lessons) ||
    !Number.isInteger(b.current) ||
    !b.lessons[b.current]
  )
    throw Error("Invalid library");
  b.lessons.forEach(validate);
  // Older installs had only an array. IDs must agree between tabs before the first save.
  const ids = b.ids ?? b.lessons.map((_: Lesson, i: number) => "legacy-" + i);
  if (
    !Array.isArray(ids) ||
    ids.length !== b.lessons.length ||
    new Set(ids).size !== ids.length ||
    !ids.every((x) => typeof x === "string")
  )
    throw Error("Invalid lesson IDs");
  // Replace the two original demos only if the content is still untouched.
  if (!b.ids) {
    const untouched = (lesson: Lesson) =>
      ["CL1.f8104f95.", "CL1.d2737215."].includes(encode(lesson).slice(0, 13));
    const kept = b.lessons
      .map((l: Lesson, i: number) => ({ l, i }))
      .filter(({ l }: { l: Lesson }) => !untouched(l));
    if (kept.length === b.lessons.length) return { ...b, ids };
    const current =
      kept.findIndex(({ i }: { i: number }) => i === b.current) + 1;
    return {
      lessons: [sample, ...kept.map(({ l }: { l: Lesson }) => l)],
      current,
      ids: ["example-triangle", ...kept.map(({ i }: { i: number }) => ids[i])],
    };
  }
  return { ...b, ids };
}
export function initialBook() {
  try {
    return loadBook(localStorage.getItem(libraryKey));
  } catch {
    return loadBook(null);
  }
}
const equal = (a: Lesson, b: Lesson) =>
  a === b || JSON.stringify(a) === JSON.stringify(b);

// Each tab keeps its own open document. Apply just the changes it made
// since its last save to the latest library under the shared write lock.
export class LibraryWriter {
  private aliases = new Map<string, string>();
  constructor(private previous: Book) {}
  write(next: Book, store: Pick<Storage, "getItem" | "setItem">) {
    const previous = this.previous;
    const raw = store.getItem(libraryKey);
    const latest = loadBook(raw);
    const aliases = new Map(this.aliases);
    const alias = (id: string) => aliases.get(id) ?? id;
    let conflict = false;
    if (
      (!raw || !JSON.parse(raw).ids) &&
      previous === next &&
      (!raw || JSON.stringify(latest) === JSON.stringify(next))
    ) {
      store.setItem(libraryKey, JSON.stringify(next));
      return false;
    }
    if (previous === next) return false;
    const byId = new Map(latest.ids.map((id, i) => [id, latest.lessons[i]]));
    const before = new Map(
      previous.ids.map((id, i) => [id, previous.lessons[i]]),
    );
    const retained = new Set(next.ids);
    for (const [id, old] of before) {
      if (retained.has(id)) continue;
      const other = byId.get(alias(id));
      if (other && equal(old, other)) byId.delete(alias(id));
      else if (other) conflict = true;
    }
    next.ids.forEach((id, i) => {
      const lesson = next.lessons[i],
        old = before.get(id);
      if (old === lesson) return;
      const other = byId.get(alias(id));
      if (other && equal(other, lesson)) return;
      if (old && (!other || !equal(old, other))) {
        // Preserve the other writer's version. Further edits stay on our copy.
        aliases.set(id, newId());
        conflict = true;
      }
      byId.set(alias(id), lesson);
    });
    const ids = [...byId.keys()];
    if (!ids.length) throw Error("The library changed in another tab.");
    const current = Math.max(0, ids.indexOf(alias(next.ids[next.current])));
    store.setItem(
      libraryKey,
      JSON.stringify({ ids, lessons: [...byId.values()], current }),
    );
    this.aliases = aliases;
    this.previous = next;
    return conflict;
  }
}
