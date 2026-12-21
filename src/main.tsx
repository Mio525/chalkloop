import {
  useState,
  useSyncExternalStore,
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Circle,
  Pencil,
  Play,
  ScanLine,
  QrCode,
  Plus,
  ChevronRight,
  CircleHelp,
  Undo2,
  Redo2,
  Eraser,
  Type,
  X,
  Pause,
  BookOpen,
  Trash2,
  Check,
  SkipBack,
  SkipForward,
  Expand,
  ArrowRight,
  ArrowLeft,
  Scissors,
  MapPin,
  List,
  FileText,
} from "lucide-react";

import "./style.css";
import {
  sample,
  triangleLesson,
  blank,
  simplify,
  validate,
  type Lesson,
  type Mark,
  type Step,
} from "./lesson";
import { QuestionSlip } from "./QuestionSlip";
import { readQuestion, locate, type Pin } from "./question";
import { Paper } from "./Paper";
import { Proof } from "./Proof";
import { mathHint } from "./rearrange";
import { Theorem, Dimensions, ExploreAreas } from "./Theorem";
import { initialBook, libraryKey, newId, LibraryWriter } from "./library";
import { draftPrefix, forgetDraft } from "./planDraft";
import { encode, frames } from "./pack";
import { tile } from "./codec";
import { Scan, Share } from "./Transfer";
import "./studio.css";

import { Classroom } from "./Classroom";
import { useClassSession, freshClass } from "./classSession";
import { Ink, colors } from "./Ink";
import "./library.css";

function Modal({
  labelledBy,
  close,
  children,
}: {
  close: () => void;
  labelledBy?: string;
  children: ReactNode;
}) {
  const d = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = d.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    dialog
      .querySelector<HTMLElement>("#class-title")
      ?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : "Lesson tools"}
      ref={d}
      onCancel={(event) => {
        if (labelledBy === "class-title") {
          event.preventDefault();
          const back = d.current?.querySelector<HTMLButtonElement>(
            ".at-home .class-top button, .backlink, .end-flow, .plan-form .class-actions button[type=button]",
          );
          if (back) back.click();
          else if (!d.current?.querySelector(".plan-form")) close();
        } else close();
      }}
    >
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}

// Keep frame-by-frame updates in the board. Neither a pen sample nor a
// playback tick needs to rebuild navigation, forms or the lesson list.
function createSurface() {
  let time = 1,
    line: number[] = [];
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((f) => f());
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    time: () => time,
    line: () => line,
    seek(value: number) {
      if (value !== time) {
        time = value;
        emit();
      }
    },
    draw(points: number[]) {
      if (points !== line) {
        line = points;
        emit();
      }
    },
  };
}
function Surface({
  surface,
  children,
}: {
  surface: ReturnType<typeof createSurface>;
  children: (time: number, line: number[]) => ReactNode;
}) {
  const time = useSyncExternalStore(surface.subscribe, surface.time);
  const line = useSyncExternalStore(surface.subscribe, surface.line);
  return children(time, line);
}
function App() {
  const [book, setBook] = useState(initialBook),
    [writer] = useState(() => new LibraryWriter(book)),
    [conflict, setConflict] = useState(false),
    [saved, save] = useState(true);
  const { lessons, current, ids } = book,
    lesson = lessons[current];
  const [session, setSession, protectedTab] = useClassSession();
  const [initialHome, landHome] = useState(location.hash === "#home");
  const launchClass = () => {
    landHome(false);
    play(false);
    show("class");
  };
  const [paper, setPaper] = useState(
    () =>
      location.hash === "#paper" &&
      ids[current] === "example-triangle" &&
      JSON.stringify(lesson) === JSON.stringify(sample),
  );
  const [asked, setAsked] = useState<{ index: number; pin: Pin }>();
  const [idx, select] = useState(
      lesson.reply?.step ?? (lesson.triangle ? 1 : 0),
    ),
    [watch, view] = useState(
      !!lesson.triangle ||
        !!lesson.reply ||
        ids[current].startsWith("received:"),
    ),
    [focus, zoom] = useState(false),
    [modal, show] = useState(
      !["#paper", "#lesson"].includes(location.hash) ||
        session.stage !== "start"
        ? "class"
        : "",
    );
  const [past, undo] = useState<Lesson[]>([]),
    [future, redo] = useState<Lesson[]>([]);
  const [color, paint] = useState(0),
    [tool, pick] = useState("Pen"),
    [point, place] = useState([0, 0]);
  const firstBook = useRef(book);
  const awaitingSave = useRef(
    new Map<string, { lesson: Lesson; raw: string; refresh: () => void }>(),
  );
  const [surface] = useState(createSurface);
  const { seek, draw } = surface;
  const [playing, play] = useState(false),
    [speed, rate] = useState(1);
  const [answer, respond] = useState(""),
    [result, grade] = useState(""),
    [ready, setReady] = useState(location.protocol === "file:");
  const [hint, giveHint] = useState("");
  const [error, warn] = useState("");
  // Two imports can produce identical status text. Each one gets its own timer.
  const [received, setReceived] = useState<{ message: string } | null>(null);
  useEffect(() => {
    if (!received) return;
    const timer = window.setTimeout(() => setReceived(null), 5500);
    return () => window.clearTimeout(timer);
  }, [received]);
  const { steps } = lesson,
    step = steps[idx],
    quiz = step.quiz;
  const locked = watch && !!quiz && !result;
  const reply = watch && lesson.reply?.step === idx ? lesson.reply : undefined;
  const duration =
    lesson.triangle && idx < 3
      ? [1350, 2050, 1100][idx]
      : Math.max(1800, Math.min(12000, step.marks.length * 600));
  const sharing = modal === "share" || modal === "proof";
  const mathQuiz = useMemo(
    () =>
      !!lesson.triangle &&
      idx === 2 &&
      JSON.stringify(quiz) ===
        JSON.stringify(triangleLesson(...lesson.triangle).steps[2].quiz),
    [lesson, idx, quiz],
  );
  // Prepare a short strip only after interaction stops. Longer lessons
  // generate their codes progressively when the user opens Share.
  useEffect(() => {
    if (paper || !watch || modal || playing) return;
    const timer = setTimeout(() => {
      if (
        document.hidden ||
        lesson.steps.length > 6 ||
        lesson.steps.some((s) => s.marks.length > 5)
      )
        return;
      // Optional warming must never interrupt editing a file near its size limit.
      let packets: string[];
      try {
        packets = frames(encode(lesson));
      } catch {
        return;
      }
      if (packets.length === 3)
        for (const packet of packets) void tile(packet).catch(() => {});
    }, 330);
    return () => clearTimeout(timer);
  }, [lesson, paper, watch, modal, playing]);
  const code = useMemo(
    () => (sharing || paper ? encode(lesson) : ""),
    [lesson, sharing, paper],
  );
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !modal) zoom(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [modal]);
  // A changed diagram can invalidate a saved pin, drawing or question code.
  const plainTriangle = useMemo(
    () =>
      lesson.triangle &&
      JSON.stringify(lesson) ===
        JSON.stringify(triangleLesson(...lesson.triangle)),
    [lesson],
  );
  function experiment(a: number, b: number, at = 1) {
    const id = "experiment:" + newId();
    setBook({
      ids: [...ids, id],
      lessons: [...lessons, triangleLesson(a, b)],
      current: lessons.length,
    });
    undo([]);
    redo([]);
    setReceived(null);
    view(true);
    go(at);
  }
  function resizeTriangle(a: number, b: number) {
    const at = idx === 2 ? 1 : idx;
    if (!ids[current].startsWith("experiment:")) experiment(a, b, at);
    else commit(triangleLesson(a, b), at);
  }
  useLayoutEffect(() => {
    // A rapid reload may unload the document before a queued lock is granted.
    // Flushing synchronously on pagehide prevents losing the newest stroke.
    let pending = true;
    const persist = () => {
      if (!pending) return;
      pending = false;
      const drafts = awaitingSave.current;
      awaitingSave.current = new Map();
      try {
        if (writer.write(book, localStorage)) setConflict(true);
        save(true);
      } catch {
        save(false);
        return;
      }
      // Keep the tab copy until the queued library write actually succeeds.
      // Another edit during the wait belongs to a new revision of the draft.
      if (drafts.size) {
        try {
          const stored: Lesson[] = JSON.parse(
            localStorage.getItem(libraryKey)!,
          ).lessons;
          for (const [id, { lesson, raw, refresh }] of drafts) {
            const target = JSON.stringify(lesson);
            if (
              sessionStorage.getItem(draftPrefix + id) === raw &&
              stored.some((l) => JSON.stringify(l) === target) &&
              forgetDraft(id)
            )
              refresh();
          }
        } catch {
          // Leave recovery available if the browser stopped allowing storage.
        }
      }
    };
    window.addEventListener("pagehide", persist, { once: true });
    // Coalesce rapid slider and pen changes, flushing immediately on exit.
    const timer = window.setTimeout(
      () => {
        if (navigator.locks)
          void navigator.locks.request(libraryKey, persist).catch(persist);
        else persist();
      },
      book === firstBook.current ? 0 : 75,
    );
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", persist);
      pending = false;
    };
  }, [book, writer]);
  useEffect(() => {
    if (
      import.meta.env.PROD &&
      location.protocol !== "file:" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker
        .register("./sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
          if (navigator.serviceWorker.controller) setReady(true);
          else
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => setReady(true),
              { once: true },
            );
        })
        .catch(() => setReady(false));
    }
  }, []);
  useEffect(() => {
    if (!playing) return;
    let id = 0,
      last = performance.now();
    const tick = (now: number) => {
      const delta = (Math.max(0, Math.min(now - last, 80)) * speed) / duration;
      last = now;
      const next = Math.min(1, surface.time() + delta);
      seek(next);
      if (next === 1) play(false);
      else id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, duration, speed, surface, seek]);
  useLayoutEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        modal === "class" ? "#ffffff" : paper ? "#143795" : "#f8f9fc",
      );
  }, [paper, modal]);
  function close() {
    show("");
    warn("");
  }
  function go(
    i: number,
    replay = false,
    question: Step["quiz"] | null = steps[i]?.quiz,
  ) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      replay = false;
    select(i);
    respond("");
    grade("");
    giveHint("");
    seek(replay ? 0 : 1);
    play(replay && !question);
    draw([]);
    pick("Pen");
    close();
  }
  function open(l: Lesson, i = -1, asStudent = false) {
    if (asStudent && i < 0) {
      const raw = JSON.stringify(l);
      i = lessons.findIndex(
        (item, j) =>
          !ids[j].startsWith("experiment:") && JSON.stringify(item) === raw,
      );
    }
    if (i >= 0 && ids[i].startsWith("received:")) asStudent = true;
    setPaper(false);
    window.scrollTo(0, 0);
    setReceived(null);
    setBook({
      ids: i < 0 ? [...ids, (asStudent ? "received:" : "") + newId()] : ids,
      lessons: i < 0 ? [...lessons, l] : lessons,
      current: i < 0 ? lessons.length : i,
    });
    undo([]);
    redo([]);
    zoom(false);
    view(asStudent || !!l.triangle || !!l.reply);
    const start = l.reply?.step ?? (!asStudent && l.triangle ? 1 : 0);
    go(start, asStudent && !l.reply, l.steps[start].quiz ?? null);
  }
  function replace(l: Lesson, i = idx) {
    setBook({
      ids,
      lessons: lessons.map((x, j) => (current === j ? l : x)),
      current,
    });
    go(Math.min(i, l.steps.length - 1));
  }
  function commit(l: Lesson, i = idx) {
    if (l.plan && (l.steps !== lesson.steps || l.title !== lesson.title))
      l = { ...l, plan: undefined };
    // A pin points at the exact drawing. Clear it on edits that could move the target.
    if (l.reply && (l.steps !== lesson.steps || l.triangle !== lesson.triangle))
      l = { ...l, reply: undefined };
    try {
      // Validate the same JSON size limit without compressing every slider change.
      if (new TextEncoder().encode(JSON.stringify(validate(l))).length > 256000)
        throw Error();
    } catch {
      warn("Lesson limit reached. Save a file and start a new lesson.");
      return;
    }
    undo([...past.slice(-39), lesson]);
    redo([]);
    // Editing a received lesson or a pinned reply must leave the source
    // available for question codes, even after the tab closes.
    if (
      ids[current].startsWith("received:") ||
      (lesson.reply && !l.reply) ||
      (lesson.plan && !l.plan)
    ) {
      setBook({
        ids: [...ids, "draft:" + newId()],
        lessons: [...lessons, l],
        current: lessons.length,
      });
      go(Math.min(i, l.steps.length - 1));
      setReceived({ message: "Editing a copy. Original in Library." });
    } else replace(l, i);
    pick(tool);
  }
  function update(change: Partial<Step>) {
    commit({
      ...lesson,
      steps: steps.map((s, j) => (j === idx ? { ...s, ...change } : s)),
    });
  }
  function add(m: Mark) {
    update({ marks: [...step.marks, m] });
  }
  function xy(e: PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.round(
        Math.min(1000, Math.max(0, ((e.clientX - r.left) * 1000) / r.width)),
      ),
      Math.round(
        Math.min(510, Math.max(0, ((e.clientY - r.top) * 510) / r.height)),
      ),
    ];
  }
  function disk(p: number[]): Mark {
    const [x, y, ex = x, ey = y] = p;
    return {
      c: color,
      p: [x, y],
      r: Math.max(
        1,
        Math.min(
          500,
          x,
          1000 - x,
          y,
          510 - y,
          Math.round(Math.hypot(ex - x, ey - y)),
        ),
      ),
    };
  }
  function capture(e: PointerEvent<SVGSVGElement>) {
    if (watch || !e.isPrimary || e.button !== 0) return;
    play(false);
    seek(1);
    if (tool === "Text") {
      place(xy(e));
      show("text");
    }
    if (tool === "Pen" || tool === "Circle") {
      e.currentTarget.setPointerCapture(e.pointerId);
      draw(xy(e));
    }
  }
  function form(
    fields: [string, string, number, boolean?][],
    onSave: (v: string[]) => void,
    extra?: ReactNode,
  ) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const values = fields.map(([name]) => String(f.get(name)).trim());
          if (values.some((v, i) => !v && !fields[i][3])) {
            warn("Fill in the required fields.");
            return;
          }
          onSave(values);
        }}
      >
        {fields.map(([name, value, max, optional], i) => (
          <label key={name}>
            {name}
            {optional ? " (optional)" : ""}
            {max > 100 ? (
              <textarea
                autoFocus={!i && window.innerWidth > 800}
                autoComplete="off"
                name={name}
                required={!optional}
                maxLength={max}
                defaultValue={value}
              />
            ) : (
              <input
                autoFocus={!i && window.innerWidth > 800}
                autoComplete="off"
                name={name}
                required={!optional}
                maxLength={max}
                defaultValue={value}
              />
            )}
          </label>
        ))}
        <div className="row actions">
          <button className="dark" type="submit">
            {modal === "new" ? "Create lesson" : "Save"}
          </button>
          {extra}
        </div>
      </form>
    );
  }
  function describe() {
    if (modal === "class")
      return (
        <Classroom
          initialHome={initialHome}
          board={() => {
            close();
            openBoard();
          }}
          ready={ready}
          session={session}
          set={setSession}
          lessons={lessons}
          protectedTab={protectedTab}
          librarySaved={saved}
          savePlan={(l, id, refresh) => {
            try {
              const raw = sessionStorage.getItem(draftPrefix + id);
              if (raw)
                awaitingSave.current.set(id, { lesson: l, raw, refresh });
            } catch {
              /* Saving the finished lesson can still succeed. */
            }
            open(l, -1, true);
            setSession({ ...freshClass(), plan: l });
            show("class");
          }}
          open={(l) => open(l, -1, true)}
        />
      );
    if (modal === "ask" || (modal === "received" && asked)) {
      const incoming = modal === "received" ? asked : undefined;
      const source = incoming ? lessons[incoming.index] : lesson;
      const pin = incoming?.pin ?? {
        x: 64,
        y: 64,
        step: idx,
        kind: 0,
        hidden: locked,
      };
      const end = pin.step - (pin.hidden ? 1 : 0);
      const preview = (
        <>
          {end >= 0 && source.triangle && (
            <Theorem sides={source.triangle} stage={end} time={1} />
          )}
          {source.steps.slice(0, end + 1).map((s, i) => (
            <g key={i}>
              {s.marks.map((m, j) => (
                <Ink key={j} m={m} />
              ))}
            </g>
          ))}
        </>
      );
      return (
        <QuestionSlip
          initial={pin}
          lesson={source}
          board={preview}
          incoming={!!incoming}
          edit={(pin, note) => {
            const updated = {
              ...source,
              plan: undefined,
              title: ("Reply · " + source.title.replace(/^Reply · /, "")).slice(
                0,
                80,
              ),
              reply: {
                step: pin.step,
                x: pin.x,
                y: pin.y,
                note,
                afterQuiz: !!source.steps[pin.step].quiz && !pin.hidden,
              },
            };
            try {
              encode(updated);
            } catch {
              warn(
                "This lesson is full. Shorten the note or make a smaller lesson.",
              );
              return;
            }
            open(updated);
            setReceived({
              message: "Reply ready. Use Share to send it.",
            });
          }}
        />
      );
    }
    if (modal === "rearrange" && lesson.triangle)
      return <Proof sides={lesson.triangle} close={close} />;
    if (sharing)
      return (
        <Share
          initialTest={modal === "proof"}
          teacher={!!lesson.plan}
          code={code}
          title={lesson.title}
          replay={(l) => open(l, -1, true)}
        />
      );
    if (modal === "scan")
      return (
        <Scan
          question={(code) => {
            const pin = readQuestion(code);
            const index = locate(lessons, pin);
            play(false);
            setAsked({ index, pin });
            show("received");
          }}
          open={(l, message) => {
            open(l, -1, true);
            setReceived({ message });
          }}
        />
      );
    if (modal === "chapters")
      return (
        <>
          <h2>Lesson steps</h2>
          <div className="steps">
            {steps.map((s, i) => (
              <button
                key={i}
                className="step"
                aria-current={i === idx ? "step" : undefined}
                onClick={() => {
                  go(i, true);
                  window.scrollTo(0, 0);
                }}
              >
                <b aria-hidden="true">{i + 1}</b>
                <span>{s.name}</span>
                {i === idx && <Check />}
              </button>
            ))}
          </div>
        </>
      );
    if (modal === "library")
      return (
        <>
          <h2>Library</h2>
          <button className="outline full" onClick={launchClass}>
            {session.stage === "start" ? "Teach a class" : "Return to class"}
          </button>
          <button className="dark full" onClick={() => show("new")}>
            <Plus />
            New lesson
          </button>
          <p>
            Stored in this browser. Save a lesson file before clearing your
            data.
          </p>
          {lessons.map((l, i) => (
            <div className="row item" key={i}>
              <button
                aria-describedby={"count-" + i}
                aria-current={i === current ? "true" : undefined}
                onClick={() => open(l, i)}
              >
                <FileText />
                <span>
                  {l.title}
                  {ids[i].startsWith("experiment:")
                    ? " · " + l.triangle?.join(" × ")
                    : ids[i].startsWith("draft:")
                      ? " · Edited copy"
                      : ""}
                </span>
                {i === current && <Check />}
              </button>
              <small id={"count-" + i}>
                {l.steps.length} {l.steps.length === 1 ? "step" : "steps"}
              </small>
              {i !== current && (
                <button
                  aria-label={"Delete " + l.title}
                  onClick={() => {
                    if (confirm("Delete this local lesson?"))
                      setBook({
                        ids: ids.filter((_, j) => j !== i),
                        lessons: lessons.filter((_, j) => j !== i),
                        current: current - (i < current ? 1 : 0),
                      });
                  }}
                >
                  <Trash2 />
                </button>
              )}
            </div>
          ))}
          <button className="outline full" onClick={() => open(sample)}>
            New Pythagoras example
          </button>
        </>
      );
    if (modal === "help")
      return (
        <>
          <h2>How Chalkloop works</h2>
          <p>
            In Class check, choose Create a check to write your own questions.
            Library stores it as a lesson. Share it with another teacher, who
            can scan it and choose Teach this check. Use Adapt to change
            questions. Editing the drawing in Edit creates a separate lesson.
          </p>
          <p>
            Try a second lesson with Scan → Try a damaged sheet. You can also
            open a photo there, or scan the codes on a printout.
          </p>
          <p>
            Choose Ask about this step to mark the board. A tutor with the same
            lesson can use Scan to open the question QR or enter its 12
            characters. Creating a reply keeps the original lesson. Editing the
            drawing or steps removes the pin from the edited copy.
          </p>
          <p>
            Paper turns a short lesson into a sheet with three tabs. Tear one
            off to test the remaining codes. For longer lessons, Paper opens the
            full set of codes. For a short lesson, Save image puts all three
            codes in one picture.
          </p>
          <p>
            The triangle sliders start an experiment in Library. Your original
            stays there too. Select the first step to replay from the beginning.
            Use Library to create a lesson. In Edit, draw or place text. Select
            the pencil on the current step to edit its caption. Each step adds
            to the board. Erase a mark on the step that created it.
          </p>
          <p>
            Questions come before their step’s new marks. Watch to try one.
            Answers are stored in the lesson for self-checks, so use this for
            practice only.
          </p>
          <p>
            Choose Share lesson to print or display codes. Each device needs
            Chalkloop loaded first. Use Scan to receive even if one code is
            missing. Anyone with the codes can read the lesson. Avoid personal
            data.
          </p>
          <p>
            {ready
              ? "This copy is ready offline."
              : "Keep the app open until offline setup finishes. If unavailable, use the standalone HTML."}
          </p>
          {location.protocol !== "file:" && (
            <p>
              While online,{" "}
              <a href="./Chalkloop.html" download="Chalkloop.html">
                download the viewer
              </a>{" "}
              for another computer. Transfer the HTML file and open it in a
              browser. Send your lesson separately.
            </p>
          )}
        </>
      );
    if (modal === "new" || modal === "title")
      return (
        <>
          <h2>{modal === "new" ? "New lesson" : "Rename lesson"}</h2>
          {form(
            [["Lesson title", modal === "new" ? "" : lesson.title, 80]],
            ([title]) =>
              modal === "new"
                ? open(blank(title))
                : commit({ ...lesson, title }),
          )}
        </>
      );
    if (modal === "text")
      return (
        <>
          <h2>Place text</h2>
          {form([["Board text", "", 60]], ([t]) => {
            const ctx = document.createElement("canvas").getContext("2d")!;
            ctx.font = "650 63px DM Sans Variable, sans-serif";
            const w = ctx.measureText(t).width,
              size = Math.max(12, Math.min(72, Math.floor((940 * 72) / w)));
            if ((w * size) / 72 > 960) {
              warn("Shorten this line to fit.");
              return;
            }
            add({
              t,
              c: color,
              size,
              p: [
                Math.max(
                  14,
                  Math.min(point[0], Math.floor(980 - (w * size) / 72)),
                ),
                Math.max(size, Math.min(480, point[1])),
              ],
            });
            pick("Pen");
          })}
        </>
      );
    if (modal === "quiz")
      return (
        <>
          <h2>{quiz ? "Edit" : "Add"} question</h2>
          <p>
            Asked before this step is revealed. Use a short answer with one
            spelling.
          </p>
          {form(
            [
              ["Question", quiz?.prompt ?? "", 160],
              ["Correct answer", quiz?.answer ?? "", 80],
              ["Explanation", quiz?.why ?? "", 300, true],
            ],
            ([prompt, answer, why]) =>
              update({ quiz: { prompt, answer, why } }),
            quiz && (
              <button type="button" onClick={() => update({ quiz: undefined })}>
                Remove question
              </button>
            ),
          )}
        </>
      );
    const fresh = modal === "add";
    return (
      <>
        <h2>{fresh ? "Add step" : "Edit step"}</h2>
        {form(
          [
            ["Step name", fresh ? "" : step.name, 60],
            ["Caption", fresh ? "" : step.note, 300, true],
          ],
          ([name, note]) =>
            fresh
              ? commit(
                  { ...lesson, steps: [...steps, { name, note, marks: [] }] },
                  steps.length,
                )
              : update({ name, note }),
          !fresh && steps.length > 1 && (!lesson.triangle || idx > 2) && (
            <button
              type="button"
              onClick={() => {
                if (confirm("Remove this step and its drawings?"))
                  commit({
                    ...lesson,
                    steps: steps.filter((_, i) => i !== idx),
                  });
              }}
            >
              <Trash2 />
              Delete step
            </button>
          ),
        )}
      </>
    );
  }
  function openBoard(copy?: Lesson) {
    setPaper(false);
    window.scrollTo(0, 0);
    if (copy) {
      view(true);
      // When the same bytes are already in the library, replay the decoded data
      // without creating another identical library entry.
      setBook({
        ...book,
        lessons: lessons.map((l, i) => (i === current ? copy : l)),
      });
      const target = copy.reply?.step ?? 0;
      go(target, !copy.reply, copy.steps[target].quiz ?? null);
      setReceived({ message: "Recovered from 2 of 3 codes" });
    }
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>("#lesson")
        ?.focus({ preventScroll: true }),
    );
  }
  const paperButton = (
    <button
      aria-pressed={paper}
      onClick={() => {
        if (paper) {
          openBoard();
          return;
        }
        play(false);
        if (lesson.plan || frames(encode(lesson)).length !== 3) {
          show("share");
          return;
        }
        setReceived(null);
        setPaper(true);
        window.scrollTo(0, 0);
      }}
    >
      <Scissors />
      Paper
    </button>
  );
  const modeControls = (
    <>
      <button
        aria-pressed={!paper && watch}
        onClick={() => {
          setPaper(false);
          view(true);
          if (!watch) go(0, true);
          zoom(false);
          window.scrollTo(0, 0);
        }}
      >
        <Play fill={watch ? "currentColor" : "none"} />
        Watch
      </button>
      <button
        aria-pressed={!paper && !watch}
        onClick={() => {
          setPaper(false);
          view(false);
          go(idx);
          zoom(false);
          window.scrollTo(0, 0);
        }}
      >
        <Pencil />
        Edit
      </button>
    </>
  );
  const marked = steps[0].marks.length > 0 || !!steps[1]?.marks.length;
  const proofButton =
    watch && !locked && idx === 1 && lesson.triangle ? (
      <button
        className={marked ? "why-annotated" : "why"}
        onClick={() => {
          play(false);
          seek(1);
          show("rearrange");
        }}
      >
        See the proof <ChevronRight />
      </button>
    ) : null;
  const libraryButton = (
    <button onClick={() => show("library")}>
      <BookOpen />
      Library
    </button>
  );
  const scanButton = (
    <button onClick={() => show("scan")}>
      <ScanLine />
      Scan
    </button>
  );
  const next = () => {
    zoom(false);
    go((idx + 1) % steps.length, true);
    if (window.innerWidth < 801) window.scrollTo({ top: 0 });
  };
  return (
    <>
      <a className="skip" href={paper ? "#paper" : "#lesson"}>
        Skip to lesson
      </a>
      <header>
        <div className="bar row">
          <button
            className="brand"
            aria-label="Back to Chalkloop lessons"
            onClick={launchClass}
          >
            <ArrowLeft /> Chalkloop
          </button>
          <nav aria-label="Main" className="row desktop">
            {libraryButton}
            {paperButton}
            {scanButton}
          </nav>
          <button
            className="help"
            onClick={() => show("help")}
            aria-label="Help"
          >
            <CircleHelp />
            <span>Help</span>
          </button>
          <span
            role="status"
            className={"ready row" + (received ? " notification" : "")}
          >
            {received ? (
              <>
                <Check />
                {received.message}
              </>
            ) : ready ? (
              <>
                <Check />
                Ready offline
              </>
            ) : (
              "Offline setup pending"
            )}
          </span>
          <button
            className="dark share"
            onClick={() => {
              play(false);
              show("share");
            }}
          >
            <QrCode />
            Share<span> lesson</span>
          </button>
        </div>
      </header>
      <nav className="mobile" aria-label="Main">
        {libraryButton}
        {paperButton}
        {modeControls}
        {scanButton}
      </nav>
      {paper ? (
        <Paper
          launchClass={launchClass}
          active={session.stage !== "start"}
          key={code}
          code={code}
          lesson={lesson}
          enter={openBoard}
        />
      ) : (
        <main tabIndex={-1} id="lesson" className={focus ? "focused" : ""}>
          {!saved && (
            <p role="alert">
              Storage unavailable. Use Share → Save file before closing this
              tab.
            </p>
          )}
          {conflict && (
            <p role="status">
              Another tab changed this lesson. Its version was preserved. Reload
              to see all saved lessons.{" "}
              <button onClick={() => setConflict(false)}>Dismiss</button>
            </p>
          )}
          <div className="title row">
            <h1>
              {lesson.title}
              {!watch && (
                <button
                  aria-label="Rename lesson"
                  onClick={() => show("title")}
                >
                  <Pencil />
                </button>
              )}
            </h1>
            <div className="switch row">{modeControls}</div>
          </div>
          {!modal && error && <p role="alert">{error}</p>}
          <div
            className={watch ? "layout reading-mode" : "layout writing-mode"}
          >
            <section>
              <Surface surface={surface}>
                {(time, line) => (
                  <div className="board">
                    <svg
                      className={"canvas " + (watch ? "watch" : tool)}
                      role="img"
                      viewBox="0 0 1000 510"
                      aria-label={[
                        step.name,
                        locked ? "" : step.note,
                        lesson.triangle && idx >= 1 && !(locked && idx === 1)
                          ? "Square areas: " +
                            lesson.triangle[0] ** 2 +
                            " plus " +
                            lesson.triangle[1] ** 2 +
                            " equals " +
                            (lesson.triangle[0] ** 2 +
                              lesson.triangle[1] ** 2) +
                            "."
                          : "",
                        lesson.triangle
                          ? "A right triangle with sides " +
                            lesson.triangle.join(" and ")
                          : "",
                      ].join(" ")}
                      onPointerDown={capture}
                      onPointerMove={(e) => {
                        if (
                          line.length &&
                          line.length < 4094 &&
                          e.currentTarget.hasPointerCapture(e.pointerId)
                        )
                          draw([
                            ...(tool === "Circle" ? line.slice(0, 2) : line),
                            ...xy(e),
                          ]);
                      }}
                      onPointerCancel={() => draw([])}
                      onPointerUp={(e) => {
                        if (
                          line.length &&
                          e.currentTarget.hasPointerCapture(e.pointerId)
                        ) {
                          if (tool === "Circle") {
                            add(disk([...line.slice(0, 2), ...xy(e)]));
                            draw([]);
                            return;
                          }
                          const p = simplify([...line, ...xy(e)]);
                          add({
                            c: color,
                            p:
                              p.length === 4 && p[0] === p[2] && p[1] === p[3]
                                ? p.slice(0, 2)
                                : p,
                          });
                          draw([]);
                        }
                      }}
                    >
                      {lesson.triangle && (
                        <Theorem
                          sides={lesson.triangle}
                          stage={locked ? idx - 1 : idx}
                          time={locked ? 1 : time}
                        />
                      )}
                      {steps.slice(0, idx + 1).map((s, i) => (
                        <g key={i}>
                          {s.marks.map((m, j) => (
                            <Ink
                              key={j}
                              m={m}
                              amount={
                                i < idx
                                  ? 1
                                  : locked
                                    ? 0
                                    : Math.max(
                                        0,
                                        Math.min(1, time * s.marks.length - j),
                                      )
                              }
                              remove={
                                !watch && tool === "Eraser" && i === idx
                                  ? () =>
                                      update({
                                        marks: s.marks.filter(
                                          (_, a) => a !== j,
                                        ),
                                      })
                                  : undefined
                              }
                            />
                          ))}
                        </g>
                      ))}
                      {line.length > 0 && (
                        <Ink
                          m={
                            tool === "Circle"
                              ? disk(line)
                              : { c: color, p: line }
                          }
                        />
                      )}
                    </svg>
                    {reply && !(locked && reply.afterQuiz) && (
                      <span
                        aria-hidden="true"
                        className="target"
                        style={{
                          left: (reply.x / 127) * 100 + "%",
                          top: (reply.y / 127) * 51 + "cqw",
                        }}
                      />
                    )}
                    {!reply &&
                      !marked &&
                      proofButton &&
                      lesson.triangle &&
                      time === 1 &&
                      !playing && <ExploreAreas sides={lesson.triangle} />}
                    {!reply && !marked && proofButton}
                    {!watch && (
                      <div className="toolbar row">
                        {[Pencil, Eraser, Type, Circle].map((Icon, i) => {
                          const t = ["Pen", "Eraser", "Text", "Circle"][i];
                          return (
                            <button
                              key={t}
                              aria-pressed={tool === t}
                              aria-label={t}
                              title={
                                [
                                  "Draw",
                                  "Erase a mark on this step",
                                  "Tap the board to place text",
                                  "Drag from the center to draw a filled circle",
                                ][i]
                              }
                              onClick={() => {
                                pick(t);
                                play(false);
                                seek(1);
                              }}
                            >
                              <Icon />
                            </button>
                          );
                        })}
                        <i />
                        {colors.slice(0, 4).map((c, i) => (
                          <button
                            key={c}
                            className="swatch"
                            aria-label={["White", "Yellow", "Mint", "Coral"][i]}
                            aria-pressed={color === i}
                            onClick={() => {
                              paint(i);
                              if (tool === "Eraser") pick("Pen");
                            }}
                          >
                            <span style={{ backgroundColor: c }} />
                          </button>
                        ))}
                        <i />
                        <button
                          aria-label="Undo"
                          disabled={!past.length}
                          onClick={() => {
                            redo([lesson, ...future]);
                            undo(past.slice(0, -1));
                            replace(past.at(-1)!);
                          }}
                        >
                          <Undo2 />
                        </button>
                        <button
                          aria-label="Redo"
                          disabled={!future.length}
                          onClick={() => {
                            undo([...past, lesson]);
                            redo(future.slice(1));
                            replace(future[0]);
                          }}
                        >
                          <Redo2 />
                        </button>
                      </div>
                    )}
                    <div className="playback row">
                      <button
                        aria-label="Previous step"
                        disabled={!idx}
                        onClick={() => go(idx - 1, watch)}
                      >
                        <SkipBack fill="currentColor" />
                      </button>
                      <button
                        className="play"
                        aria-label={playing ? "Pause" : "Replay step"}
                        disabled={locked}
                        onClick={() => {
                          if (!playing && time >= 1) seek(0);
                          play(!playing);
                        }}
                      >
                        {playing ? (
                          <Pause fill="currentColor" />
                        ) : (
                          <Play fill="currentColor" />
                        )}
                      </button>
                      <button
                        aria-label="Skip forward"
                        disabled={locked || idx === steps.length - 1}
                        onClick={() => {
                          if (steps[idx + 1]?.quiz) zoom(false);
                          go(idx + 1, watch);
                        }}
                      >
                        <SkipForward fill="currentColor" />
                      </button>
                      <input
                        type="range"
                        style={
                          {
                            "--progress": (locked ? 0 : time * 100) + "%",
                          } as React.CSSProperties
                        }
                        aria-label="Step position"
                        min="0"
                        max="1"
                        step=".001"
                        disabled={locked}
                        value={locked ? 0 : time}
                        onChange={(e) => {
                          play(false);
                          seek(+e.target.value);
                        }}
                      />
                      <select
                        aria-label="Playback speed"
                        value={speed}
                        onChange={(e) => rate(+e.target.value)}
                      >
                        {[0.5, 1, 1.5, 2].map((v) => (
                          <option key={v} value={v}>
                            {v.toFixed(1).replace("2.0", "2")}×
                          </option>
                        ))}
                      </select>
                      <button
                        aria-label={
                          focus ? "Close expanded board" : "Expand board"
                        }
                        disabled={locked}
                        onClick={() => zoom(!focus)}
                      >
                        <Expand />
                      </button>
                    </div>
                  </div>
                )}
              </Surface>
              {lesson.triangle &&
                (plainTriangle ? (
                  <Dimensions sides={lesson.triangle} change={resizeTriangle} />
                ) : (
                  <button
                    className="outline full"
                    onClick={() => experiment(...lesson.triangle!)}
                  >
                    Explore a fresh triangle
                  </button>
                ))}
              {reply && (
                <div className="reply-note">
                  <b>
                    <MapPin />
                    Tutor’s note
                  </b>
                  {locked && reply.afterQuiz
                    ? "Your tutor marked the solution. Try the question first to reveal their note."
                    : reply.note}
                </div>
              )}
              {(reply || marked) && proofButton}
              {watch && (
                <button
                  className="ask"
                  onClick={() => {
                    play(false);
                    seek(1);
                    show("ask");
                  }}
                >
                  <MapPin />
                  Ask about this step
                </button>
              )}
            </section>
            <aside>
              {watch && (
                <button
                  className="chapters"
                  onClick={() => show("chapters")}
                  aria-label={`Step ${idx + 1} of ${steps.length}, choose a lesson step`}
                >
                  <List />
                  Step {idx + 1} of {steps.length}
                  <span aria-hidden="true">
                    <i
                      style={{
                        transform: `scaleX(${(idx + 1) / steps.length})`,
                      }}
                    />
                  </span>
                </button>
              )}
              <h2>
                Lesson steps{" "}
                <small>
                  {idx + 1} of {steps.length}
                </small>
              </h2>
              {lesson.plan && session.stage === "start" && (
                <div className="check-controls">
                  <button
                    className="outline full"
                    onClick={() => {
                      setSession({ ...freshClass(), plan: lesson });
                      launchClass();
                    }}
                  >
                    Teach this check
                  </button>
                  <small>Teacher copy · Includes both answers.</small>
                  <button
                    className="outline full"
                    onClick={() =>
                      open(
                        {
                          title: "Practice · " + lesson.title,
                          steps: lesson.steps,
                        },
                        -1,
                        true,
                      )
                    }
                  >
                    Open student copy
                  </button>
                </div>
              )}
              {watch && quiz && (
                <div className="question">
                  <h2>{quiz.prompt}</h2>
                  {locked && hint ? (
                    <>
                      <p role="status" className="hint">
                        {hint}
                      </p>
                      <div className="hint-actions">
                        <button
                          className="dark"
                          onClick={() => {
                            giveHint("");
                            respond("");
                            requestAnimationFrame(() =>
                              document
                                .querySelector<HTMLInputElement>(
                                  ".question input",
                                )
                                ?.focus(),
                            );
                          }}
                        >
                          Try again
                        </button>
                        <button
                          className="outline"
                          onClick={() => {
                            giveHint("");
                            grade("Solution");
                            seek(1);
                          }}
                        >
                          Show answer
                        </button>
                      </div>
                    </>
                  ) : locked ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!answer.trim()) return;
                        const correct =
                          (mathQuiz &&
                          /^[0-9]+([.,][0-9]+)?$/.test(answer.trim())
                            ? String(Number(answer.trim().replace(",", ".")))
                            : answer.trim().normalize().toLowerCase()) ===
                          quiz.answer.normalize().toLowerCase();
                        if (mathQuiz && !correct && lesson.triangle) {
                          giveHint(mathHint(...lesson.triangle, answer));
                          return;
                        }
                        grade(correct ? "Correct!" : "Compare your answer");
                        const animate = !matchMedia(
                          "(prefers-reduced-motion: reduce)",
                        ).matches;
                        seek(animate ? 0 : 1);
                        play(animate);
                      }}
                    >
                      <input
                        aria-label="Your answer"
                        placeholder="Your answer…"
                        name="answer"
                        inputMode={mathQuiz ? "decimal" : "text"}
                        autoComplete="off"
                        maxLength={80}
                        required
                        value={answer}
                        onChange={(e) => respond(e.target.value)}
                      />
                      <button className="dark">Check answer</button>
                    </form>
                  ) : (
                    <>
                      <strong role="status">
                        {result} · {quiz.answer}
                      </strong>
                      {mathQuiz &&
                        lesson.triangle &&
                        Number(answer) ===
                          lesson.triangle[0] ** 2 + lesson.triangle[1] ** 2 && (
                          <p>
                            You found the area of the square. Its side length is
                            the square root of that area.
                          </p>
                        )}
                      <p>{quiz.why}</p>
                      <button onClick={() => go(idx, true)}>Try again</button>
                    </>
                  )}
                </div>
              )}
              <div className="steps">
                {steps.map((s, i) => (
                  <button
                    key={i}
                    className="step"
                    aria-current={i === idx ? "step" : undefined}
                    title={!watch && i === idx ? "Edit step" : s.name}
                    onClick={() =>
                      !watch && i === idx ? show("step") : go(i, watch)
                    }
                  >
                    <b aria-hidden="true">{i + 1}</b>
                    <span>
                      {s.name}
                      {s.note && idx === i && !locked && <em>{s.note}</em>}
                      {idx === i &&
                        i === 1 &&
                        !marked &&
                        !reply &&
                        lesson.triangle &&
                        watch &&
                        !locked && (
                          <span className="guide">
                            Tap a square to see the calculation.
                          </span>
                        )}
                    </span>
                    {!watch && i === idx ? (
                      <Pencil />
                    ) : s.quiz ? (
                      <CircleHelp />
                    ) : null}
                  </button>
                ))}
              </div>
              {watch && !locked && (
                <button className="next full" onClick={next}>
                  {idx + 1 === steps.length ? "Start over" : "Next step"}
                  <ArrowRight />
                </button>
              )}
              {!watch && (
                <>
                  <button
                    className="outline full dashed"
                    disabled={steps.length >= 32}
                    onClick={() => show("add")}
                  >
                    <Plus />
                    Add step
                  </button>
                  <button className="outline full" onClick={() => show("quiz")}>
                    <CircleHelp />
                    {quiz ? "Edit question" : "Add question"}
                  </button>
                </>
              )}
              {session.stage !== "start" && (
                <button className="outline full" onClick={launchClass}>
                  Return to class
                </button>
              )}
              <button
                className="try"
                onClick={() => {
                  play(false);
                  show("proof");
                }}
              >
                <QrCode />
                <span>
                  Try offline sharing
                  <small>Hide one code. Recover the lesson.</small>
                </span>
                <ChevronRight />
              </button>
              {!watch && (
                <button className="new" onClick={() => show("new")}>
                  <Plus />
                  New lesson
                </button>
              )}
            </aside>
          </div>
        </main>
      )}
      {modal && (
        <Modal
          labelledBy={
            modal === "class"
              ? "class-title"
              : modal === "rearrange"
                ? "why-title"
                : modal === "ask" || modal === "received"
                  ? "question-title"
                  : undefined
          }
          close={close}
        >
          {describe()}
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
