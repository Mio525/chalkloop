import { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import { Download, ArrowLeft, MapPin, Pencil } from "lucide-react";
import { prompts, questionCode, lessonId, prefix, type Pin } from "./question";
import type { Lesson } from "./lesson";
import { tile } from "./codec";
import "./question.css";

export function QuestionSlip({
  lesson,
  initial,
  board,
  edit,
  incoming,
}: {
  lesson: Lesson;
  initial: Pin;
  board: ReactNode;
  edit: (pin: Pin, note: string) => void;
  incoming: boolean;
}) {
  const [pin, set] = useState(initial);
  const [view, change] = useState<"pick" | "send" | "preview" | "read">(
    incoming ? "read" : "pick",
  );
  const [reply, write] = useState(false);
  const [src, setImage] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useMemo(() => lessonId(lesson), [lesson]);
  const code = questionCode(id, pin);
  const picking = view === "pick";
  const step = lesson.steps[pin.step];
  useEffect(() => {
    heading.current?.focus();
    if (view !== "send") return;
    let active = true;
    setImage("");
    tile(prefix + code)
      .then((url) => {
        if (active) setImage(url);
      })
      .catch(() => {
        if (active) setImage("error");
      });
    return () => {
      active = false;
    };
  }, [view, code]);
  const position = {
    left: (pin.x * 100) / 127 + "%",
    top: (pin.y * 100) / 127 + "%",
  };
  const preview = (
    <>
      <svg className="canvas watch" aria-hidden="true" viewBox="0 0 1000 510">
        {board}
      </svg>
      <span className="target" style={position} aria-hidden="true" />
    </>
  );
  function move(x: number, y: number) {
    const clamp = (v: number) => Math.min(127, Math.max(0, Math.round(v)));
    set({ ...pin, x: clamp(x), y: clamp(y) });
  }
  return (
    <section className="slip">
      <h2 ref={heading} tabIndex={-1} id="question-title">
        {picking
          ? "Where did you get stuck?"
          : view === "send"
            ? "Your question code"
            : view === "preview"
              ? "Tutor preview"
              : "A student has a question"}
      </h2>
      <p className="slip-context">
        {lesson.title} / Step {pin.step + 1}
      </p>
      {view === "send" ? (
        <>
          <div className="stub-back">
            {src && src !== "error" ? (
              <img alt="Question QR code" src={src} />
            ) : (
              <div className="waiting">
                {src ? "Use the written code below." : "Preparing code…"}
              </div>
            )}
            <strong>{code.match(/.{4}/g)?.join(" ")}</strong>
          </div>
          <p>
            Show this to your tutor or write down the 12 characters. On the
            device with this lesson, choose <b>Scan</b> to read the QR or enter
            the code.
          </p>
          <p className="privacy">
            It carries your question, the lesson version and where you pointed.
            No name or answer is included.
          </p>
          <button className="dark full" onClick={() => change("preview")}>
            Preview tutor view
          </button>
          <div className="row actions">
            <button onClick={() => change("pick")}>
              <ArrowLeft />
              Change
            </button>
            {src && src !== "error" && (
              <a
                className="outline"
                download="chalkloop-question.png"
                href={src}
              >
                <Download />
                Save QR
              </a>
            )}
          </div>
        </>
      ) : (
        <>
          {picking ? (
            <p>
              Tap the board to move the ring. You can also use the arrow keys.
            </p>
          ) : (
            <h3>{prompts[pin.kind]}</h3>
          )}
          {picking ? (
            <div className="point-board">
              {preview}
              <button
                className="mark-spot"
                aria-label="Mark a spot on the board"
                aria-describedby="coordinates"
                onClick={(e) => {
                  if (!e.detail) return;
                  const b = e.currentTarget.getBoundingClientRect();
                  move(
                    (127 * (e.clientX - b.x)) / b.width,
                    (127 * (e.clientY - b.y)) / b.height,
                  );
                }}
                onKeyDown={(e) => {
                  const d = e.shiftKey ? 10 : 1;
                  if (
                    ![
                      "ArrowLeft",
                      "ArrowRight",
                      "ArrowUp",
                      "ArrowDown",
                    ].includes(e.key)
                  )
                    return;
                  e.preventDefault();
                  move(
                    pin.x +
                      (e.key === "ArrowRight"
                        ? d
                        : e.key === "ArrowLeft"
                          ? -d
                          : 0),
                    pin.y +
                      (e.key === "ArrowDown"
                        ? d
                        : e.key === "ArrowUp"
                          ? -d
                          : 0),
                  );
                }}
              />
            </div>
          ) : (
            <div
              className="point-board"
              role="img"
              aria-label="Question marked on the lesson board"
              aria-describedby="coordinates"
            >
              {preview}
            </div>
          )}
          <span className="coordinates" id="coordinates" aria-live="polite">
            {Math.round((pin.x * 100) / 127)}% from left,{" "}
            {Math.round((pin.y * 100) / 127)}% from top. {step.name}
          </span>
          {pin.hidden && (
            <p className="before">Before the solution · {step.quiz?.prompt}</p>
          )}
          {picking ? (
            <>
              <label>
                What would you like to ask?
                <select
                  value={pin.kind}
                  onChange={(e) => set({ ...pin, kind: +e.target.value })}
                >
                  {prompts.map((p, i) => (
                    <option key={i} value={i}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <button className="dark full" onClick={() => change("send")}>
                <MapPin />
                Make question code
              </button>
            </>
          ) : (
            <>
              <p>{step.name}</p>
              {reply ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const note = String(
                      new FormData(e.currentTarget).get("note"),
                    ).trim();
                    if (note) edit(pin, note);
                  }}
                >
                  <label>
                    Your explanation
                    <textarea
                      name="note"
                      autoFocus
                      required
                      maxLength={220}
                      placeholder="This will appear beside the marked spot."
                    />
                  </label>
                  <button className="dark full">Create reply copy</button>
                </form>
              ) : (
                <button className="dark full" onClick={() => write(true)}>
                  <Pencil />
                  {incoming ? "Explain in a copy" : "Reply on this device"}
                </button>
              )}
              {!incoming && !reply && (
                <button className="full" onClick={() => change("send")}>
                  <ArrowLeft />
                  Back to code
                </button>
              )}
              {(incoming || reply) && (
                <p className="privacy">
                  Write one note, then share the new copy with the student. The
                  original stays unchanged.
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
