import { createPortal } from "react-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { type Topic } from "./topics";
export function nextSteps(t: Topic, groups: number[][][]) {
  const [a, b] = t.checks;
  return groups.map((g) =>
    g.map(([first, second]) => {
      if (first < 0 && second < 0) return null;
      if (second < 0)
        return {
          action: "Check in",
          task: b.question,
          prompt:
            "No second answer was recorded. Try it in your own words and explain your choice.",
        };
      if (second !== b.key)
        return {
          action:
            first === a.key
              ? "Compare the questions"
              : "Try a different approach",
          task:
            b.question +
            " You chose “" +
            b.options[second] +
            "”. " +
            (t.hints?.[second] || "What would you change?"),
          prompt: "Check · " + t.secondWhy,
        };
      if (t.challenge)
        return {
          action: first === a.key ? "Take it further" : "Try it another way",
          task: t.challenge[0],
          prompt: t.challenge[1],
        };
      return {
        action: first === a.key ? "Teach it back" : "Make it stick",
        task:
          first === a.key
            ? "Invent a similar question. Choose a tempting wrong answer and explain what makes it tempting."
            : "Solve the second question again without looking at the choices. Explain each step in your own words.",
        prompt: b.question,
      };
    }),
  );
}
export function Support({
  groups,
  t,
  demo,
  back,
}: {
  groups: number[][][];
  t: Topic;
  demo: boolean;
  back: () => void;
}) {
  const tasks = nextSteps(t, groups);
  const cards = tasks.map((g, j) =>
    !g.some(Boolean) ? null : (
      <section className="feedback-set" key={j}>
        <h3>
          Group {j + 1} · {t.name}
          {demo ? " · Simulated" : ""}
        </h3>
        <div>
          {g.map(
            (task, i) =>
              task && (
                <article
                  key={i}
                  className={
                    task.task.length + task.prompt.length > 225 ? "dense" : ""
                  }
                >
                  <b>
                    Group {j + 1} · Slip {i + 1} {demo ? " · Sample" : ""}
                  </b>
                  <h4>{task.action}</h4>
                  <p>{task.task}</p>
                  <small>{task.prompt}</small>
                </article>
              ),
          )}
        </div>
      </section>
    ),
  );
  return (
    <>
      <p>
        Keep the list private. Read a prompt aloud or cut out each card. Fold
        the check under before handing it back. Match both the group and slip
        number.
      </p>
      <div className="support-list">{cards}</div>
      <div className="class-actions end">
        <button onClick={back}>
          <ArrowLeft /> Results
        </button>
        <button className="dark" onClick={() => window.print()}>
          <Printer /> Print feedback
        </button>
      </div>
      {createPortal(
        <div className="feedback-pages">{cards}</div>,
        document.body,
      )}
    </>
  );
}
