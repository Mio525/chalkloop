import { test } from "node:test";
import assert from "node:assert/strict";
import { loadBook, LibraryWriter, type Book } from "../src/library";
import { blank } from "../src/lesson";
function setup() {
  let raw = JSON.stringify({ current: 0, lessons: [blank("Before")] });
  const store = {
    getItem: () => raw,
    setItem: (_k: string, v: string) => {
      raw = v;
    },
  };
  const a = loadBook(raw),
    b = loadBook(raw);
  return {
    a,
    b,
    first: new LibraryWriter(a),
    second: new LibraryWriter(b),
    store,
    read: () => loadBook(raw),
  };
}
function rename(book: Book, title: string) {
  return {
    ...book,
    lessons: book.lessons.map((l, i) =>
      i === book.current ? { ...l, title } : l,
    ),
  };
}
test("legacy tabs agree on IDs and preserve both new lessons", () => {
  const { a, b, first, second, store, read } = setup();
  assert.deepEqual(a.ids, b.ids);
  for (const [writer, book, name] of [
    [first, a, "first"],
    [second, b, "second"],
  ] as const) {
    writer.write(
      {
        ...book,
        current: 1,
        lessons: [...book.lessons, blank(name)],
        ids: [...book.ids, name],
      },
      store,
    );
  }
  assert.deepEqual(
    read().lessons.map((l) => l.title),
    ["Before", "first", "second"],
  );
});
test("same-document conflict preserves both and later edits stay on fork", () => {
  const { a, b, first, second, store, read } = setup();
  first.write(rename(a, "first"), store);
  const v = rename(b, "second");
  assert.equal(second.write(v, store), true);
  assert.equal(second.write(rename(v, "revised"), store), false);
  assert.deepEqual(
    read().lessons.map((l) => l.title),
    ["first", "revised"],
  );
  assert.equal(read().current, 1);
});
test("stale delete cannot erase an updated lesson", () => {
  const { a, first, second, store, read } = setup();
  first.write(rename(a, "changed elsewhere"), store);
  assert.equal(
    second.write(
      { ids: ["fresh"], lessons: [blank("mine")], current: 0 },
      store,
    ),
    true,
  );
  assert.deepEqual(
    read().lessons.map((l) => l.title),
    ["changed elsewhere", "mine"],
  );
});
test("failed writes can be retried, unreadable libraries are left intact", () => {
  const { a, first, store, read } = setup();
  const next = rename(a, "after");
  assert.throws(() =>
    first.write(next, {
      ...store,
      setItem() {
        throw Error("quota");
      },
    }),
  );
  first.write(next, store);
  assert.equal(read().lessons[0].title, "after");
  assert.throws(() =>
    first.write(rename(next, "third"), {
      ...store,
      getItem: () => "{bad json",
    }),
  );
  assert.equal(read().lessons[0].title, "after");
});
