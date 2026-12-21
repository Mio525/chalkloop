import { Slip } from "./Slip";
import { Ink } from "./Ink";
import { topics, type Topic, type followUps } from "./topics";

export function ClassArt({ topic: t }: { topic: Topic }) {
  const preset = topics.indexOf(t);
  return (
    <figure
      className="slip-hero"
      aria-label="Preview of the first question and a sample response slip"
    >
      <div className="diagram" aria-hidden="true">
        {preset === 0 ? (
          <svg viewBox="0 0 420 246">
            <path
              className="guide"
              d="M72 37H342V214M58 37V211M52 37H64M52 211H64M100 229H332M100 223V235M332 223V235"
            />
            <path
              fill="#6296ff"
              fillOpacity=".43"
              stroke="#fff"
              strokeWidth="2.4"
              d="M100 37V211H332Z"
            />
            <path
              stroke="#fff"
              strokeWidth="2"
              fill="none"
              d="M100 192H119V211"
            />
            <path stroke="#ffdc79" strokeWidth="5" d="M100 37L332 211" />
            <g fill="white">
              <text x="72" y="136">
                3
              </text>
              <text x="204" y="240">
                4
              </text>
              <text
                fill="#ffe091"
                x="190"
                y="83"
                transform="rotate(36.87 190 83)"
              >
                c = ?
              </text>
            </g>
          </svg>
        ) : (
          <svg viewBox="0 0 1000 510">
            {t.drawing.map((m, i) => (
              <Ink key={i} m={m} />
            ))}
          </svg>
        )}
      </div>
      <div className="piece">
        <Slip id={0} marks={[(t.checks[0].key + 3) % 4, t.checks[1].key, 1]} />
      </div>
      <figcaption>Fill H to ask for help.</figcaption>
    </figure>
  );
}

export function Requests({
  topic: t,
  data,
  discussed,
  toggle,
}: {
  topic: Topic;
  data: ReturnType<typeof followUps>;
  discussed: number[];
  toggle: (id: number) => void;
}) {
  const { asked, correct, unclear, flags } = data;
  return (
    <div className="requests">
      <h3>
        {asked.length === 0
          ? "No confirmed help requests"
          : asked.length === 1
            ? "1 student asked for help"
            : asked.length + " students asked for help"}
      </h3>
      {correct > 0 && (
        <p>{correct} got the second answer right and still asked for help.</p>
      )}
      {unclear > 0 && (
        <p role="alert">
          Check {unclear} unclear H {unclear === 1 ? "mark" : "marks"} against
          the paper before clearing the session.
        </p>
      )}
      {asked.length > 0 && (
        <p role="status" className="discussion-total">
          {discussed.length} of {asked.length} discussed
        </p>
      )}
      {flags.length > 0 && (
        <div className="request-list">
          {flags.map(({ group, slip, check, second, first, correct }) => {
            const id = (group - 1) * 6 + slip - 1;
            const done = discussed.includes(id);
            return (
              <details key={group + "-" + slip}>
                <summary>
                  {done ? "✓ " : ""}Group {group}, slip {slip}
                  <span>
                    {check
                      ? "Check H"
                      : second < 0
                        ? "No answer"
                        : t.checks[1].options[second] +
                          (correct ? " (correct)" : "")}
                  </span>
                </summary>
                <p>
                  {check
                    ? "Return to Marks and confirm the H circle."
                    : second < 0
                      ? "What part of the question could we start with together?"
                      : correct
                        ? "You chose " +
                          t.checks[1].options[second] +
                          ". Which step would you like to work through together?"
                        : t.hints?.[second] ||
                          "What was the last step you felt sure of?"}
                </p>
                {!check && first >= 0 && (
                  <p>
                    First choice was {t.checks[0].options[first]}.{" "}
                    {t.ideas[first][1]}
                  </p>
                )}
                {!check && (
                  <button
                    type="button"
                    className="discussion-toggle"
                    aria-label={
                      (done ? "Discussed · Undo" : "Mark as discussed") +
                      " · Group " +
                      group +
                      ", slip " +
                      slip
                    }
                    aria-pressed={done}
                    onClick={() => toggle(id)}
                  >
                    {done ? "Discussed · Undo" : "Mark as discussed"}
                  </button>
                )}
              </details>
            );
          })}
        </div>
      )}
      {!flags.length && (
        <p>
          Check in quietly. A blank H circle may mean someone chose not to ask.
        </p>
      )}
    </div>
  );
}
