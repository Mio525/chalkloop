import { letters, type Topic } from "./topics";

// A human-readable label to help match a worksheet to the right revision.
// It is deliberately short. Check the title too. It cannot authenticate a reply.
export function sheetNumber(t: Topic) {
  const content = [
    t.name,
    t.checks.map((q) => [q.question, ...q.options, q.key]),
    t.ideas.map((x) => x[1]),
    t.why,
    t.secondWhy,
    [...t.drawing, ...t.reveal].map((m) => [m.c, m.p, m.t, m.r, m.size]),
  ];
  let id = 0;
  for (const v of new TextEncoder().encode(JSON.stringify(content)))
    id = (id * 131 + v) % 10000;
  return String(id).padStart(4, "0");
}
export function readReturns(t: Topic, text: string) {
  const number = sheetNumber(t);
  const rows: {
    line: number;
    first: number;
    last: number;
    help: boolean;
    code: string;
  }[] = [];
  const issues: string[] = [];
  const seen = new Set<string>();
  let repeated = false;
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const m = /^([0-9]{4})\s*([A-D])\s*([A-D])\s*([HE])$/i.exec(line.trim());
    if (!m || m[1] !== number || rows.length === 36) {
      issues.push(
        "Line " +
          (i + 1) +
          " · " +
          (!m
            ? "Check the format"
            : m[1] !== number
              ? "Different sheet number"
              : "Start another batch after 36 replies"),
      );
      continue;
    }
    const code = m.slice(2).join("").toUpperCase();
    if (seen.has(code)) repeated = true;
    seen.add(code);
    rows.push({
      line: i + 1,
      first: letters.indexOf(code[0]),
      last: letters.indexOf(code[1]),
      help: code[2] === "H",
      code,
    });
  }
  const [a, b] = t.checks;
  const requests = rows.filter((r) => r.help);
  const correctWithHelp = requests.filter((r) => r.last === b.key);
  const revisit = rows.filter((r) => !r.help && r.last !== b.key);
  const discuss = [...requests, ...revisit].map((r) => ({
    ...r,
    why:
      r.last === b.key
        ? "Asked for help after a correct answer"
        : r.help
          ? "Asked for help"
          : "Check their reasoning",
    prompt:
      r.last === b.key
        ? "Which step felt uncertain? Talk me through how you chose “" +
          b.options[r.last] +
          "”."
        : t.hints?.[r.last] ||
          "How did you decide on “" +
            b.options[r.last] +
            "”? What changes if we go back to the first example?",
  }));
  return {
    rows,
    issues,
    repeated,
    requests,
    correctWithHelp,
    revisit,
    discuss,
    firstCorrect: rows.filter((r) => r.first === a.key).length,
    lastCorrect: rows.filter((r) => r.last === b.key).length,
  };
}
