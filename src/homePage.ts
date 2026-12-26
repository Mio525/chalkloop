import type { Check, Mark } from "./lesson";
import { letters, topics, type Topic } from "./topics";
import { sheetNumber } from "./homeLogic";
import screen from "./homeScreen.css?inline";
import print from "./homePrint.css?inline";

// Only text from a topic is interpolated, always as escaped text. Drawing
// coordinates, sizes, colors and choice indices come from validated marks.
const esc = (x: string) =>
  x
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const series = [0, 1, 2, 3];
const row = (f: (i: number) => string) => series.map(f).join("");
function board(marks: Mark[]) {
  const dark = ["#132b62", "#903706", "#006049", "#962641", "#142855"];
  const light = ["#fff", "#ffe369", "#81f4c4", "#ffad92", "#c7dbff"];
  return `<svg viewBox="0 0 1000 510" aria-hidden="true" class="miniature">${marks
    .map((m) => {
      const [x, y] = m.p;
      const ink = `style="--c:${light[m.c]};--k:${dark[m.c]}"`;
      if (m.t)
        return `<text x="${x}" y="${y}" ${ink} font-size="${m.size}" ${m.t.length > 9 && x === 160 ? `textLength="${Math.min(788, m.t.length * (m.size ?? 40) * 0.55)}" lengthAdjust="spacingAndGlyphs"` : ""}>${esc(m.t)}</text>`;
      if (m.r || m.p.length === 2)
        return `<circle cx="${x}" cy="${y}" r="${m.r || 4}" ${ink}/>`;
      return `<polyline points="${m.p.join(" ")}" ${ink}/>`;
    })
    .join("")}</svg>`;
}
function illustration(t: Topic) {
  const figures = [
    `<path class="mark dash" d="M98 24H266V150M74 137V25M85 156H268"/>
 <path fill="#58dbad" fill-opacity=".52" stroke="#fff" stroke-width="2" d="M104 23V137H256Z"/>
 <path class="mark" d="M104 122H119V137M70 24H79M70 137H79"/>
 <path d="M104 23L256 137" stroke="#ffdf80" stroke-width="4"/>
 <text x="80" y="88">3</text><text x="172" y="159">4</text>
 <text x="185" y="69" transform="rotate(36.87 185 69)" class="large">c = ?</text>`,
    `<path class="mark" d="M65 30H145L136 135H74ZM215 30H295L286 135H224Z"/>
 <path d="M70 82H140L136 134H74Z" fill="#95defd"/>
 <path d="M222 108H288L286 134H224Z" fill="#ffdd88"/>
 <text x="95" y="69">½</text><text x="244" y="94">¼</text><text x="171" y="93" class="large">+</text>`,
    `<path class="mark" d="M121 53Q121 13 156 13T191 53M80 142L89 55Q94 35 117 35H188Q218 35 223 56L231 142ZM105 105Q110 93 120 93H185Q206 94 206 110V141H105Z"/>
 <text x="133" y="77" class="large">$40</text>
 <g transform="rotate(-13 241 96)"><path class="paper" d="M177 101L203 75H303V127H203Z"/><circle fill="#143373" cx="197" cy="101" r="5"/><text class="dark" x="209" y="109">25% off</text></g>`,
  ];
  // A renamed or reworded explanation can still use the original diagram.
  // Never guess from the title alone when the numbers may have changed.
  const q = t.checks[0];
  const art =
    figures[
      topics.findIndex(
        ({ checks: [a] }) =>
          q.question === a.question &&
          q.key === a.key &&
          q.options.every((option, i) => option === a.options[i]),
      )
    ];
  return art
    ? `<svg aria-hidden="true" viewBox="0 0 360 178" class="scene">${art}</svg>`
    : "";
}
function choices(q: Check, key: string) {
  return `<div class="picker ${q.options.some((o) => o.length > 8) ? "wide" : ""}">${row((i) => `<input id="${key + i}" type="radio" name="${key}" autocomplete="off"><label for="${key + i}"><b>${letters[i]}</b>${esc(q.options[i])}</label>`)}</div>`;
}
// The same nodes print in reading order. All paths are on paper, so a
// student without a device can use the letter to find their own prompt.
export function homePage(t: Topic) {
  const n = sheetNumber(t),
    [a, b] = t.checks;
  const tile = board([...t.drawing, ...t.reveal]);
  const title = esc(t.name);
  const end = (q: Check) => `${letters[q.key]} · ${esc(q.options[q.key])}`;
  const option = (k: string, q: Check) =>
    `<div class="answer">${row((i) => `<span class="${k}${i}">${q.key === i ? "That works." : "Look again."} </span>`)}<b>${end(q)}</b></div>`;
  const count =
    t.ideas.reduce((n, idea) => n + idea[1].length, 0) +
    t.why.length +
    t.secondWhy.length +
    t.checks.reduce(
      (n, q) => n + q.question.length + q.options.join("").length,
      0,
    );
  const body = `<main class="take ${count > 900 ? "dense" : ""}">
<div class="mast"><strong><svg aria-hidden="true" width="23" height="23" viewBox="0 0 40 40" fill="none"><rect width="40" height="40" rx="12" fill="#006255"/><path d="M20 9a11 11 0 1 1-10 6.4" stroke="#acffcd" stroke-width="4.3" stroke-linecap="round"/><path d="m8.4 9.1 10.9 0L13.9 18Z" fill="white" transform="rotate(-14 14 12)"/></svg>Chalkloop</strong><span>Lesson ${n}</span></div>
<h1>${title}</h1>
<p class="web">Choose an answer to see a hint. Keep your first choice marked.</p>${illustration(t)}
<p class="paperonly">Cover the lower sections. Work down the page, one step at a time. Circle your choices.</p>
<section role="group" aria-labelledby="first"><h2 id="first"><em>1.</em> ${esc(a.question)}</h2>
${choices(a, "a")}
<div class="follow"><h3 class="paperonly">Read just the hint beside your letter</h3>
${row((i) => `<p class="hint a${i}"><b>${letters[i]}</b>${esc(t.ideas[i][1])}</p>`)}</div>
</section>
<div class="after">
<input type="checkbox" id="show" autocomplete="off"><label class="reveal" for="show">Show explanation</label>
<div class="more">
<div class="worked">${tile}<div>${option("a", a)}<p>${esc(t.why)}</p></div></div>
<section role="group" aria-labelledby="second"><h2 id="second"><em>2.</em> ${esc(b.question)}</h2>
${choices(b, "b")}</section>
<div class="closing"><section role="group" aria-labelledby="feeling"><h2 id="feeling"><em>3.</em> Would you like help?</h2>
<div class="picker"><input type="radio" id="h" name="need" autocomplete="off"><label for="h"><b>H</b>I want help</label><input type="radio" id="e" name="need" autocomplete="off"><label for="e"><b>E</b>I can explain</label></div></section>
<div class="return"><div class="ticket"><strong>Tell your teacher</strong><output>${n} ${row((i) => `<span class="a${i}">${letters[i]}</span>`)}${row((i) => `<span class="b${i}">${letters[i]}</span>`)}<span class="h">H</span><span class="e">E</span><span class="paperonly">___ &nbsp; ___ &nbsp; ___</span></output>
<p class="web">Say or write these seven characters. Nothing is sent. Share the step you want to discuss.</p>
<p class="paperonly">Write your first letter, second letter and H or E. Return this line with your working.</p></div>
<p class="workline">One step I would like to discuss</p>
<div class="check">${option("b", b)}<p>${esc(t.secondWhy)}</p></div></div>
</div></div></div></main>`;
  const css = `${screen}\n@media print{${print}}`;
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${title} · Chalkloop</title><style>${css}</style>${body}</html>`;
  return { html, body, n };
}
