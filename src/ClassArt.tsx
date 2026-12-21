import { useState } from "react";
import { RotateCcw } from "lucide-react";
import "./lift.css";
import { type Topic, type followUps } from "./topics";

export function Brand() {
  return (
    <svg
      aria-hidden="true"
      className="loop-mark"
      viewBox="0 0 40 40"
      fill="none"
    >
      <rect width="40" height="40" rx="12" fill="#006255" />
      <path
        d="M20 9a11 11 0 1 1-10 6.4"
        stroke="#acffcd"
        strokeWidth="4.3"
        strokeLinecap="round"
      />
      <path
        d="m8.4 9.1 10.9 0L13.9 18Z"
        fill="white"
        transform="rotate(-14 14 12)"
      />
    </svg>
  );
}
export function LessonIcon({ i }: { i: number }) {
  return (
    <svg
      aria-hidden="true"
      className="lesson-icon"
      viewBox="0 0 60 60"
      fill="none"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect
        width="60"
        height="60"
        rx="16"
        fill={["#dcf5e8", "#ede8ff", "#ffecd3"][i] || "#e2f1ff"}
      />
      {i === 0 ? (
        <g stroke="#006756">
          <path d="M14 44V15L47 44Z" fill="#84dfb4" />
          <path d="M14 36h8v8M21 16l23 20" />
        </g>
      ) : i === 1 ? (
        <g stroke="#5745b2">
          <path d="M27 16a15 15 0 1 0 17 17H27Z" fill="#b9aafa" />
          <path d="M33 12v15h15a15 15 0 0 0-15-15Z" fill="white" />
          <path d="M27 33 18 42" />
        </g>
      ) : i === 2 ? (
        <g stroke="#984510">
          <path d="M12 31 30 13h14l3 14-19 19q-2 2-4 0L12 34Z" fill="#ffb667" />
          <path d="m23 27 10 8M38 21h.3M23 35h.3M33 27h.3" strokeWidth="3.3" />
        </g>
      ) : (
        <g stroke="#175c8a">
          <rect x="16" y="13" width="28" height="34" rx="4" fill="#a6d9ff" />
          <path d="M23 23h14M23 30h14M23 37h7" />
        </g>
      )}
    </svg>
  );
}

// The illustration shows the actual B, A and H sequence from the sample.
export function SampleArt() {
  const [take, replay] = useState(0);
  return (
    <figure
      className="sample-art"
      aria-label="Example. Slip 1 chose 13 correctly and asked for help."
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const el = event.currentTarget;
        const box = el.getBoundingClientRect();
        el.style.setProperty(
          "--turn",
          (14 * ((event.clientX - box.left) / box.width - 0.5)).toFixed(1) +
            "deg",
        );
        el.style.setProperty(
          "--tilt",
          (10 * (0.5 - (event.clientY - box.top) / box.height)).toFixed(1) +
            "deg",
        );
      }}
      onPointerLeave={({ currentTarget: el }) => {
        el.style.removeProperty("--turn");
        el.style.removeProperty("--tilt");
      }}
    >
      <svg
        key={take}
        className="slips-scene"
        aria-hidden="true"
        viewBox="0 0 450 310"
        fill="none"
      >
        <defs>
          <pattern
            id="pinholes"
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1" fill="#ceffe8" opacity=".3" />
          </pattern>
          <linearGradient id="sampleShade" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#ffffff" />
            <stop offset="1" stopColor="#eef5ec" />
          </linearGradient>
          <linearGradient id="scanning" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#37e492" stopOpacity="0" />
            <stop offset="1" stopColor="#37e492" stopOpacity=".3" />
          </linearGradient>
        </defs>
        <rect width="440" height="310" fill="url(#pinholes)" />
        <g className="back-slip">
          <g transform="rotate(9 238 161)">
            <rect
              x="104"
              y="75"
              width="253"
              height="174"
              rx="12"
              fill="#041c1a"
              opacity=".45"
            />
            <rect
              x="103"
              y="67"
              width="253"
              height="174"
              rx="12"
              fill="#88bcac"
            />
            <rect
              x="103"
              y="62"
              width="253"
              height="174"
              rx="12"
              fill="#badbcc"
            />
          </g>
        </g>
        <g className="front-slip">
          <g transform="rotate(-10 217 158)">
            <rect
              x="81"
              y="79"
              width="266"
              height="182"
              rx="11"
              fill="#002921"
              opacity=".34"
            />
            <rect
              x="81"
              y="68"
              width="266"
              height="182"
              rx="11"
              fill="#bed4cb"
            />
            <rect
              x="81"
              y="62"
              width="266"
              height="182"
              rx="11"
              fill="url(#sampleShade)"
            />
            <rect
              x="95"
              y="76"
              width="238"
              height="154"
              rx="3"
              stroke="#143d36"
              strokeWidth="3"
            />
            <rect x="105" y="85" width="13" height="13" fill="#143d36" />
            <g fill="#143d36" fontSize="13" fontWeight="750">
              <text x="125" y="96">
                Chalkloop
              </text>
              <text x="277" y="96">
                Slip 1
              </text>
              {["A", "B", "C", "D"].map((a, j) => (
                <text key={a} textAnchor="middle" x={162 + j * 47} y="122">
                  {a}
                </text>
              ))}
              <text x="112" y="154">
                1
              </text>
              <text x="112" y="198">
                2
              </text>
              <text x="274" y="222">
                H
              </text>
            </g>
            {[0, 1].map((k) =>
              [0, 1, 2, 3].map((j) => (
                <g key={j}>
                  <circle
                    cx={162 + j * 47}
                    cy={149 + k * 42}
                    r="11"
                    stroke="#2d534d"
                    strokeWidth="1.8"
                  />
                  {j === 1 - k && (
                    <circle
                      cx={162 + j * 47}
                      cy={149 + k * 42}
                      r="8"
                      fill="#172f31"
                    />
                  )}
                </g>
              )),
            )}
            <circle
              cx="298"
              cy="217"
              r="8"
              stroke="#143d36"
              strokeWidth="1.8"
            />
            <circle
              className="request-ink"
              cx="298"
              cy="217"
              r="5.6"
              fill="#172f31"
            />
            <rect x="154" y="212" width="10" height="10" fill="#143d36" />
            <circle
              className="request-ring"
              cx="298"
              cy="217"
              r="13"
              stroke="#ed8224"
              strokeWidth="4"
            />
          </g>
        </g>
        <g
          className="finder"
          stroke="#97ffd8"
          strokeLinecap="round"
          strokeWidth="5"
        >
          <path d="M61 71V48q0-8 8-8h24M331 40h24q8 0 8 8v23M61 236v23q0 8 8 8h24M331 267h24q8 0 8-8v-23" />
        </g>
        <g className="sweep">
          <path d="M48 103H380V170H48Z" fill="url(#scanning)" />
          <path
            d="M48 170H380"
            stroke="#25e99b"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
        <g className="pencil-lift">
          <g className="pencil-tip">
            <g transform="rotate(31 367 183)">
              <path
                d="M351 92h29v144l-14.5 38-14.5-38Z"
                fill="#052e24"
                opacity=".35"
                transform="translate(5 7)"
              />
              <path fill="#ffc56b" d="M351 109h29v123l-14.5 36L351 232Z" />
              <path fill="#213e36" d="m361 257 4.5 11 4.5-11Z" />
              <path d="M351 112h29v121l-6-3-8 4-8-4-7 3Z" fill="#ffac29" />
              <path d="M351 112h8v118l-8 3Z" fill="#ffda6f" />
              <path fill="#e77816" d="M372 112h8v121l-8-3Z" />
              <rect
                x="351"
                y="82"
                height="29"
                width="29"
                rx="7"
                fill="#ff8e7e"
              />
              <rect x="351" y="98" width="29" height="17" fill="#dbede4" />
              <path d="M353 102h25m-25 8h25" stroke="#93aca1" strokeWidth="2" />
            </g>
          </g>
        </g>
      </svg>
      <span
        key={"right" + take}
        className="scan-label read-right"
        aria-hidden="true"
      >
        <svg viewBox="0 0 20 20" fill="none">
          <path
            d="m4 10 4 4 8-9"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        13 is correct
      </span>
      <span
        key={"ask" + take}
        className="scan-label read-ask"
        aria-hidden="true"
      >
        <b>H</b>Help requested
      </span>
      <button
        type="button"
        className="replay-scan"
        aria-label="Replay slip animation"
        onClick={() => replay((x) => x + 1)}
      >
        <RotateCcw />
      </button>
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
