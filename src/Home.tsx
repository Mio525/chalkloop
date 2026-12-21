import { useLayoutEffect, useMemo, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { homePage } from "./homePage";
import { readReturns } from "./homeLogic";
import { letters, type Topic } from "./topics";
import print from "./homePrint.css?inline";
import "./home.css";

export function Home({ topic: t, back }: { topic: Topic; back: () => void }) {
  const { html, body, n } = useMemo(() => homePage(t), [t]);
  const [returns, review] = useState(false);
  const [text, edit] = useState("");
  const [sample, simulate] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true });
    title.current?.closest("dialog")?.scrollTo(0, 0);
  }, [returns]);
  const [a, b] = t.checks;
  const demo = [
    [(a.key + 3) % 4, b.key, "H"],
    [a.key, b.key, "E"],
    [(a.key + 1) % 4, (b.key + 1) % 4, "E"],
  ]
    .map(([x, y, z]) => n + " " + letters[Number(x)] + letters[Number(y)] + z)
    .join("\n");
  const reply = useMemo(
    () => readReturns(t, sample ? demo : text),
    [t, sample, demo, text],
  );
  const bytes = useMemo(() => new TextEncoder().encode(html).length, [html]);
  const url = useMemo(
    () => "data:text/html;charset=utf-8," + encodeURIComponent(html),
    [html],
  );
  const leave = () => {
    if (
      !text.trim() ||
      confirm("Clear the replies you entered and return to class?")
    )
      back();
  };
  return (
    <section className="classroom at-home">
      <div className="class-top">
        <button onClick={leave}>
          <ArrowLeft />
          Class check
        </button>{" "}
        / Sheet {n}{" "}
      </div>
      <h2 id="class-title" ref={title} tabIndex={-1}>
        {returns ? "Who wants help?" : "Take-home lesson"}
      </h2>
      <div className="home-tabs">
        <button aria-pressed={!returns} onClick={() => review(false)}>
          Lesson
        </button>
        <button aria-pressed={returns} onClick={() => review(true)}>
          Read replies
        </button>
      </div>
      <div className="home-split" hidden={returns}>
        <div>
          <h3>{t.name}</h3>
          <p>
            Missed class? Give the student one file or printout. They can ask
            for help even if they get the answer right.
          </p>
          <a
            className="dark full"
            href={url}
            download={"Chalkloop-" + n + ".html"}
          >
            <Download />
            Save offline lesson
          </a>
          <small>
            {bytes.toLocaleString("en-US")} bytes · Open the HTML file in a
            browser. No app or internet needed. Some messaging apps block HTML
            files.
          </small>
          <button className="outline full" onClick={() => window.print()}>
            <Printer />
            Print worksheet
          </button>
          <small>
            Answers are included for self-study. Have the student cover the
            lower sections on paper. Keep personal details off the sheet.
          </small>
          <p className="home-tip">
            <b>On a voice call?</b> Read each question aloud, select their
            answer and use the hint to start a conversation.
          </p>
        </div>
        <iframe title="Student lesson" sandbox="" srcDoc={html} />
      </div>
      {returns && (
        <>
          <div className="home-split">
            <div>
              <h3>{t.name}</h3>
              <p>
                Ask for the sheet number, two answer letters and H for help or E
                for “I can explain”. Match the title first. Numbers can repeat
                across lessons.
              </p>
              <label>
                One reply per line
                <textarea
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="characters"
                  maxLength={800}
                  rows={3}
                  placeholder={n + " BA H"}
                  value={sample ? demo : text}
                  readOnly={sample}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
              <div className="class-actions">
                <button className="outline" onClick={() => simulate(!sample)}>
                  {sample ? "Back to my replies" : "Try sample replies"}
                </button>
                {!sample && text && (
                  <button onClick={() => edit("")}>Clear replies</button>
                )}
              </div>
              <small>
                Up to 36 replies. No names. Closing this window or reloading
                clears this list. These replies stay separate from the class
                totals.
              </small>
            </div>
            <div aria-live="polite" className="home-report">
              {sample && <strong>Simulated replies</strong>}
              {reply.issues.length > 0 && (
                <p role="alert">
                  Excluded from counts
                  <br />
                  {reply.issues.join(" · ")}
                </p>
              )}
              {!reply.rows.length ? (
                <p>
                  Enter a reply to see who wants a conversation, including
                  students who got the second answer right.
                </p>
              ) : (
                <>
                  <h3>
                    {reply.requests.length} of {reply.rows.length} asked for
                    help
                  </h3>
                  <p>
                    {reply.lastCorrect} got the second answer right.{" "}
                    <b>
                      {reply.correctWithHelp.length} of those still asked for
                      help.
                    </b>
                  </p>
                  {reply.repeated && (
                    <p>
                      Some replies match. Each line counts once. Check for
                      duplicates.
                    </p>
                  )}
                  {reply.discuss.map((r) => (
                    <article
                      key={(sample ? "sample" : "real") + r.line + r.code}
                    >
                      <b>
                        Line {r.line} · {r.code}
                      </b>
                      <div>{r.why}</div>
                      <p>{r.prompt}</p>
                      <details>
                        <summary>Guide a conversation</summary>
                        <p>
                          <b>First choice · {a.options[r.first]}</b>
                        </p>
                        <p>{t.ideas[r.first][1]}</p>
                        <p>
                          <b>Second choice · {b.options[r.last]}</b>
                        </p>
                        <p>
                          Ask for their reasoning before comparing it with this
                          explanation.
                        </p>
                        <p>{t.secondWhy}</p>
                        <p>
                          <b>Try later without choices</b>
                        </p>
                        <p>
                          {t.challenge?.[0] ||
                            "Make up a new example together. What answer would be easy to mix up, and why?"}
                        </p>
                        {t.challenge && <p>{t.challenge[1]}</p>}
                      </details>
                    </article>
                  ))}
                  {!reply.discuss.length && (
                    <p>
                      Ask a student to explain why their second answer works.
                    </p>
                  )}
                  <small>
                    A choice alone cannot tell you what someone understood.
                    Follow up directly.
                  </small>
                </>
              )}
            </div>
          </div>
        </>
      )}
      {!returns &&
        createPortal(
          <div className="home-print">
            <style media="print">{print}</style>
            <div dangerouslySetInnerHTML={{ __html: body }} />
          </div>,
          document.body,
        )}
    </section>
  );
}
