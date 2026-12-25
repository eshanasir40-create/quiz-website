// Question bank: [topic, question, options, index of correct option]
const BANK = [
  ["HTML", "Which tag creates the largest heading?", ["<h6>", "<h1>", "<head>", "<header>"], 1],
  ["HTML", "Which of these is a semantic element?", ["<div>", "<span>", "<b>", "<nav>"], 3],
  ["HTML", "Which attribute gives an image a text alternative?", ["title", "alt", "src", "name"], 1],
  ["HTML", "Which tag links an external stylesheet?", ["<style>", "<script>", "<link>", "<css>"], 2],
  ["HTML", "Which element wraps the main content of a page?", ["<main>", "<aside>", "<footer>", "<head>"], 0],
  ["CSS", "Which property changes the text colour?", ["font-color", "text-style", "color", "foreground"], 2],
  ["CSS", "In Flexbox, which property aligns items along the main axis?", ["align-items", "justify-content", "flex-wrap", "place-self"], 1],
  ["CSS", "Which symbol selects a class?", ["#", ".", "*", "&"], 1],
  ["CSS", "Which rule applies styles at specific screen sizes?", ["@import", "@keyframes", "@font-face", "@media"], 3],
  ["CSS", "Which declaration creates a grid container?", ["display: grid", "grid-mode: on", "layout: grid", "position: grid"], 0],
  ["JavaScript", "Which keyword declares a variable that cannot be reassigned?", ["var", "let", "static", "const"], 3],
  ["JavaScript", "What does typeof null return?", ['"null"', '"undefined"', '"object"', '"number"'], 2],
  ["JavaScript", "Which array method adds an item to the end?", ["push()", "pop()", "shift()", "unshift()"], 0],
  ["JavaScript", "Which method converts a JSON string into an object?", ["JSON.parse()", "JSON.stringify()", "JSON.object()", "JSON.read()"], 0],
  ["JavaScript", "What does the === operator compare?", ["Value only", "Type only", "Value and type", "Reference only"], 2],
  ["Git", "Which command uploads commits to GitHub?", ["git commit", "git clone", "git push", "git add"], 2],
  ["Git", "Which command creates a new branch?", ["git branch <name>", "git new <name>", "git fork <name>", "git make <name>"], 0],
  ["Git", "Which command stages all changes?", ["git stage --all", "git add .", "git save", "git commit ."], 1],
  ["Git", "What does git clone do?", ["Deletes a repository", "Merges two branches", "Copies a remote repository locally", "Creates a commit"], 2],
  ["Git", "Which file lists what Git should ignore?", [".gitignore", ".gitskip", "ignore.json", ".gitconfig"], 0]
];

const SEC_PER_Q = 30;
const MAX_Q = 10;
const LETTERS = ["A", "B", "C", "D"];
const CIRC = 2 * Math.PI * 52;

const $ = (id) => document.getElementById(id);
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const shuffle = (arr) => {
  const r = [...arr];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
const screens = { start: $("start-screen"), quiz: $("quiz-screen"), result: $("result-screen") };

let qs = [], answers = [], cur = 0, left = 0, limit = 0, timer = null, finished = false;

function show(name) {
  Object.keys(screens).forEach((k) => (screens[k].hidden = k !== name));
  const h = screens[name].querySelector("h1, h2");
  if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  window.scrollTo(0, 0);
}

/* Theme */
const root = document.documentElement;
function setTheme(t) {
  root.dataset.theme = t;
  $("theme-btn").textContent = t === "dark" ? "Light mode" : "Dark mode";
}
setTheme(store.get("devquiz-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("theme-btn").addEventListener("click", () => {
  const t = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(t); store.set("devquiz-theme", t);
});

/* Start screen info */
function selectedTopic() { return document.querySelector('input[name="topic"]:checked').value; }
function poolFor(topic) { return topic === "All" ? BANK : BANK.filter((b) => b[0] === topic); }
function updateInfo() {
  const n = Math.min(MAX_Q, poolFor(selectedTopic()).length);
  $("info-q").textContent = n;
  $("info-t").textContent = fmt(n * SEC_PER_Q);
  const best = store.get("devquiz-best");
  $("best").textContent = best ? `${best}%` : "--";
}
document.querySelectorAll('input[name="topic"]').forEach((r) => r.addEventListener("change", updateInfo));
updateInfo();

/* Timer */
function renderTimer() {
  $("timer").textContent = fmt(Math.max(left, 0));
  $("timer").classList.toggle("low", left <= 30);
}
function tick() {
  left--;
  renderTimer();
  if (left <= 0) finishQuiz(true);
}

/* Quiz flow */
function startQuiz() {
  qs = shuffle(poolFor(selectedTopic())).slice(0, MAX_Q).map(([cat, q, opts, ans]) => {
    const mixed = shuffle(opts.map((text, i) => ({ text, ok: i === ans })));
    return { cat, q, opts: mixed, ans: mixed.findIndex((o) => o.ok) };
  });
  answers = new Array(qs.length).fill(null);
  cur = 0; finished = false;
  limit = left = qs.length * SEC_PER_Q;
  renderTimer();
  show("quiz");
  renderQuestion();
  clearInterval(timer);
  timer = setInterval(tick, 1000);
}

function renderQuestion() {
  const item = qs[cur];
  $("progress-text").textContent = `Question ${cur + 1} of ${qs.length}`;
  $("progress-bar").style.width = `${((cur + 1) / qs.length) * 100}%`;
  $("q-cat").textContent = item.cat;
  $("question-text").textContent = item.q;

  const box = $("options");
  box.innerHTML = "";
  item.opts.forEach((o, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "option" + (answers[cur] === i ? " selected" : "");
    b.setAttribute("aria-pressed", String(answers[cur] === i));
    const l = document.createElement("span");
    l.className = "letter"; l.textContent = LETTERS[i];
    const t = document.createElement("span");
    t.textContent = o.text; // textContent shows tags like <h1> as plain text
    b.append(l, t);
    b.addEventListener("click", () => { answers[cur] = i; renderQuestion(); });
    box.appendChild(b);
  });

  const dots = $("dots");
  dots.innerHTML = "";
  qs.forEach((_, i) => {
    const d = document.createElement("button");
    d.type = "button";
    d.className = "dot" + (i === cur ? " now" : answers[i] !== null ? " done" : "");
    d.textContent = i + 1;
    d.setAttribute("aria-label", `Go to question ${i + 1}`);
    d.addEventListener("click", () => { cur = i; renderQuestion(); });
    dots.appendChild(d);
  });

  $("prev-btn").disabled = cur === 0;
  $("next-btn").textContent = cur === qs.length - 1 ? "Finish quiz" : "Next";
}

function next() {
  if (cur < qs.length - 1) { cur++; renderQuestion(); }
  else finishQuiz(false);
}
function prev() { if (cur > 0) { cur--; renderQuestion(); } }

/* Results */
function finishQuiz(auto) {
  if (finished) return;
  const blank = answers.filter((a) => a === null).length;
  if (!auto && blank && !confirm(`You have ${blank} unanswered question(s). Finish anyway?`)) return;
  finished = true;
  clearInterval(timer);

  let correct = 0, wrong = 0, skipped = 0;
  const list = $("summary");
  list.innerHTML = "";
  qs.forEach((item, i) => {
    const p = answers[i];
    let st = "skipped";
    if (p === null) skipped++;
    else if (p === item.ans) { correct++; st = "right"; }
    else { wrong++; st = "wrong"; }

    const li = document.createElement("li");
    li.className = st; li.dataset.s = st;
    const q = document.createElement("p");
    q.className = "q"; q.textContent = `${i + 1}. ${item.q}`;
    const a = document.createElement("p");
    a.className = "a";
    const yours = p === null ? "Not answered" : item.opts[p].text;
    a.textContent = st === "right"
      ? `Your answer: ${yours} (correct)`
      : `Your answer: ${yours}. Correct answer: ${item.opts[item.ans].text}`;
    li.append(q, a);
    list.appendChild(li);
  });

  const n = qs.length;
  const pct = Math.round((correct / n) * 100);
  $("percent").textContent = `${pct}%`;
  $("score-text").textContent = `${correct} / ${n}`;
  $("r-total").textContent = n;
  $("r-correct").textContent = correct;
  $("r-wrong").textContent = wrong;
  $("r-skipped").textContent = skipped;

  const verdict = pct >= 80 ? "Excellent work." : pct >= 50 ? "Good effort. Review the answers below." : "Keep practising. Review the answers below.";
  $("result-note").textContent = `${auto ? "Time is up. " : ""}${verdict} Time used: ${fmt(limit - Math.max(left, 0))}.`;

  if (pct > Number(store.get("devquiz-best") || 0)) store.set("devquiz-best", pct);

  document.querySelectorAll(".pill").forEach((p) => p.classList.toggle("active", p.dataset.f === "all"));
  filterSummary("all");
  show("result");

  const ring = $("ring");
  ring.style.strokeDasharray = CIRC;
  ring.style.strokeDashoffset = CIRC;
  ring.getBoundingClientRect(); // force layout so the animation runs
  ring.style.strokeDashoffset = CIRC * (1 - pct / 100);
}

function filterSummary(f) {
  document.querySelectorAll("#summary li").forEach((li) => { li.hidden = f !== "all" && li.dataset.s !== f; });
}

/* Events */
$("start-btn").addEventListener("click", startQuiz);
$("next-btn").addEventListener("click", next);
$("prev-btn").addEventListener("click", prev);
$("finish-btn").addEventListener("click", () => finishQuiz(false));
$("restart-btn").addEventListener("click", startQuiz);
$("home-btn").addEventListener("click", () => { updateInfo(); show("start"); });
document.querySelectorAll(".pill").forEach((p) =>
  p.addEventListener("click", () => {
    document.querySelectorAll(".pill").forEach((x) => x.classList.toggle("active", x === p));
    filterSummary(p.dataset.f);
  })
);
document.addEventListener("keydown", (e) => {
  if (screens.quiz.hidden || finished) return;
  if (["1", "2", "3", "4"].includes(e.key)) { answers[cur] = Number(e.key) - 1; renderQuestion(); }
  else if (e.key === "ArrowRight") next();
  else if (e.key === "ArrowLeft") prev();
});