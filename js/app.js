// Router, rendering and the learner journey (progress, streak, daily goal, review).
// URLs: #home, #<lesson>-<step> (e.g. #why-3), #review, #glossary
{
const $ = s => document.querySelector(s);
const side = $("#side"), main = $("#main"), crumb = $("#crumb");
const lessons = COURSE.flatMap(m => m.lessons.map(l => ({ ...l, mod: m.name })));
const live = lessons.filter(l => l.steps);
const total = live.reduce((a, l) => a + l.steps.length, 0);
const GOAL = 5;
const esc = t => String(t ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

/* ---------- saved progress (this browser only) ---------- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const seen = load("dbx-seen", {});                       // lessonId -> furthest step reached (1-based)
const st = load("dbx-state", {});                        // { last, days[], today:{d,keys[]}, quiz:{id:score}, pred:{} }
st.days ||= []; st.quiz ||= {}; st.pred ||= {};
const save = () => { try { localStorage.setItem("dbx-seen", JSON.stringify(seen)); localStorage.setItem("dbx-state", JSON.stringify(st)); } catch (e) {} };
const today = () => new Date().toLocaleDateString("en-CA");          // local YYYY-MM-DD
const dayNum = d => Math.round(new Date(d + "T12:00").getTime() / 864e5);
const streak = () => {
  const set = new Set(st.days.map(dayNum)); let n = 0, d = dayNum(today());
  if (!set.has(d)) d--;                                   // streak still alive if you learned yesterday
  while (set.has(d)) { n++; d--; }
  return n;
};
const todayCount = () => st.today?.d === today() ? st.today.keys.length : 0;
const doneSteps = () => live.reduce((a, l) => a + Math.min(seen[l.id] || 0, l.steps.length), 0);
const xp = () => Object.values(st.quiz).reduce((a, b) => a + b * 10, 0) + Object.keys(st.pred).length * 5;
const visit = key => {
  if (st.today?.d !== today()) st.today = { d: today(), keys: [] };
  if (!st.today.keys.includes(key)) st.today.keys.push(key);
  if (!st.days.includes(today())) st.days = [...st.days.slice(-60), today()];
  st.last = key; save();
};

const toast = (html, ms = 3200) => {
  let box = document.getElementById("toasts");
  if (!box) { box = document.createElement("div"); box.id = "toasts"; document.body.append(box); }
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = html;
  box.append(t); setTimeout(() => t.remove(), ms);
};
const pill = () => { $("#pill").innerHTML = `<span title="Days in a row">${streak()}-day streak</span><span title="Today's goal">${Math.min(todayCount(), GOAL)}/${GOAL} today</span>`; };

/* ---------- glossary links: first use of each term per step ---------- */
const terms = Object.entries(GLOSSARY).map(([k, d]) => {
  const alts = k.split("|").sort((a, b) => b.length - a.length).map(a => a.replace(/[.*+?^${}()[\]\\/]/g, "\\$&"));
  const caseSens = k.split("|").every(a => a.length <= 3 && a === a.toUpperCase());
  return { re: new RegExp(`(^|[^\\w-])(${alts.join("|")})(s|es)?(?![\\w-])`, caseSens ? "" : "i"), d };
});
const linkTerms = root => {
  const used = new Set();
  const doText = tn => {                                    // link terms inside one text node, left to right
    while (tn) {
      let best = null;
      terms.forEach((t, i) => { if (used.has(i)) return; const m = t.re.exec(tn.nodeValue); if (m && (!best || m.index < best.m.index)) best = { m, i, t }; });
      if (!best) return;
      used.add(best.i);
      const start = best.m.index + best.m[1].length, word = best.m[2] + (best.m[3] || "");
      const after = tn.splitText(start); after.nodeValue = after.nodeValue.slice(word.length);
      const sp = document.createElement("span"); sp.className = "gl"; sp.tabIndex = 0; sp.textContent = word; sp.dataset.d = best.t.d;
      tn.parentNode.insertBefore(sp, after);
      tn = after;
    }
  };
  const walk = node => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType === 1) { if (!/^(CODE|SPAN|BUTTON|A)$/.test(ch.tagName)) walk(ch); }
      else if (ch.nodeType === 3) doText(ch);
    }
  };
  walk(root);
};

/* ---------- sidebar ---------- */
const parse = () => {
  const m = location.hash.slice(1).match(/^([a-z]+)-(\d+)$/);
  const l = m && live.find(x => x.id === m[1]);
  return l ? { l, i: Math.min(Math.max(+m[2], 1), l.steps.length) - 1 } : null;
};
const drawSide = (r, page) => {
  side.innerHTML = `<a href="#home" class="${!r && page === "home" ? "on" : ""}"><span class="dot" style="border-color:var(--ink)"></span>Home</a>
    <a href="#review" class="${page === "review" ? "on" : ""}"><span class="dot" style="border-color:var(--violet)"></span>Review cards</a>
    <a href="#glossary" class="${page === "glossary" ? "on" : ""}"><span class="dot" style="border-color:var(--blue)"></span>Glossary</a>` +
    COURSE.map(m => `<h4>${m.name}</h4>` + m.lessons.map(l => {
      const n = l.steps?.length, s = Math.min(seen[l.id] || 0, n || 0);
      const cls = [!n ? "soon" : "live", n && s >= n ? "done" : "", r && r.l.id === l.id ? "on" : ""].join(" ");
      return `<a class="${cls}" href="${n ? "#" + l.id + "-1" : "#home"}"><span class="dot"></span>${l.title}<small>${n ? s + "/" + n : "soon"}</small></a>`;
    }).join("")).join("");
};

let stage = null;
const stopStage = () => { stage?._stop?.(); stage = null; };
const link = (href, text, pri) => `<a class="btn ${pri ? "pri" : ""} lnk" href="${href}">${text}</a>`;

/* ---------- pages ---------- */
const home = () => {
  crumb.textContent = "";
  const last = st.last;
  const lastL = last && live.find(l => last.startsWith(l.id + "-"));
  const pct = Math.round(doneSteps() / total * 100);
  main.innerHTML = `<section class="hero">
      <div><div class="kicker">A free visual course</div>
        <h1>Learn Databricks by watching it work</h1>
        <p>Every idea starts from a simple problem, then you see the fix move: data splitting across machines, Spark shuffling rows, Delta Lake writing its log. No setup, no account.</p>
        <div class="ctrl">${lastL ? link("#" + last, `Continue: ${esc(lastL.title)} →`, 1) + link("#review", "Review cards") : link("#why-1", "Start lesson 1 →", 1)}</div>
        <div class="stats">
          <div><strong>${pct}%</strong>course done</div>
          <div><strong>${streak()}</strong>day streak</div>
          <div><strong>${Math.min(todayCount(), GOAL)}/${GOAL}</strong>steps today</div>
          <div><strong>${xp()}</strong>points</div>
        </div>
        <div class="bar" style="margin-top:10px"><i style="width:${pct}%"></i></div></div>
      <div class="stage" id="stage" style="position:static"></div>
    </section>
    <h2>Course map</h2>
    <p class="cap" style="margin:-4px 0 16px">${live.length} lessons · ${total} interactive steps · about ${Math.round(total * 2.5 / 60)} hours</p>
    <div class="mods">${COURSE.map(m => {
      const ls = m.lessons.filter(l => l.steps), n = ls.reduce((a, l) => a + l.steps.length, 0), d = ls.reduce((a, l) => a + Math.min(seen[l.id] || 0, l.steps.length), 0);
      return `<div class="mod"><h3>${m.name}${n && d >= n ? ' <span class="tag ok">done</span>' : ""}</h3><p>${m.blurb}</p>
        <div class="bar thin"><i style="width:${n ? d / n * 100 : 0}%"></i></div><ol>` +
        m.lessons.map(l => l.steps ? `<li><a href="#${l.id}-1">${l.title}</a> <span>· ${l.steps.length} steps${st.quiz[l.id] != null ? " · quiz " + st.quiz[l.id] + "/" + (QUIZ[l.id]?.length || 3) : ""}</span></li>` : `<li>${l.title}<span class="tag">soon</span></li>`).join("") +
        `</ol></div>`; }).join("")}</div>`;
  stage = $("#stage");
  DIAGRAMS.platform(stage);
};

const lesson = ({ l, i }) => {
  const s = l.steps[i], n = l.steps.length, key = `${l.id}-${i + 1}`;
  const before = todayCount();
  seen[l.id] = Math.max(seen[l.id] || 0, i + 1);
  visit(key);
  if (before < GOAL && todayCount() === GOAL) toast(`<b>Daily goal reached!</b> ${GOAL} steps today · ${streak()}-day streak`);
  crumb.textContent = `${l.mod} · ${l.title}`;
  const at = live.indexOf(l), nextL = live[at + 1];
  const next = i < n - 1 ? `#${l.id}-${i + 2}` : nextL ? `#${nextL.id}-1` : "#home";
  const prev = i > 0 ? `#${l.id}-${i}` : null;
  const q = s.q;
  main.innerHTML = `<div class="step">
      <div class="text"><div class="kicker">${l.title} · step ${i + 1} of ${n}</div><h1>${s.t}</h1>
        ${q ? `<div class="pred" id="pred"><b>Predict first</b><p>${q[0]}</p>${q[1].map((a, j) => `<button data-j="${j}">${a}</button>`).join("")}<div class="why" hidden></div></div>` : ""}
        <div id="body">${s.p.map(p => `<p>${p}</p>`).join("")}
        ${s.fp ? `<div class="fp"><b>First principle</b>${s.fp}</div>` : ""}
        ${s.k ? `<p class="take">${s.k}</p>` : ""}</div></div>
      <div class="stage" id="stage"></div>
    </div>
    <div class="pager">
      ${link(prev || "#", "← Back").replace('class="btn', `style="${prev ? "" : "visibility:hidden"}" class="btn`)}
      <div class="dots">${l.steps.map((_, j) => `<a href="#${l.id}-${j + 1}" aria-label="Step ${j + 1}" class="${j === i ? "on" : j < (seen[l.id] || 0) ? "seen" : ""}"></a>`).join("")}</div>
      ${link(next, i < n - 1 ? "Next →" : nextL ? "Next lesson →" : "Finish", 1)}
    </div>`;
  linkTerms($("#body"));
  if (q) {
    $("#pred").querySelectorAll("button").forEach(b => b.onclick = () => {
      const box = $("#pred"); if (box.dataset.done) return; box.dataset.done = 1;
      const j = +b.dataset.j, ok = j === q[2];
      b.classList.add(ok ? "ok" : "no"); box.querySelectorAll("button")[q[2]].classList.add("ok");
      const w = box.querySelector(".why"); w.hidden = false; w.innerHTML = (ok ? "<b>Right!</b> " : "<b>Not quite.</b> ") + q[3] + " Now try it in the picture.";
      if (ok && !st.pred[key]) { st.pred[key] = 1; save(); toast("+5 points"); }
    });
  }
  stage = $("#stage");
  DIAGRAMS[s.d](stage, s.s ?? s.quiz);
};

const review = () => {
  crumb.textContent = "Review cards";
  const pool = live.flatMap(l => l.steps.map((s, i) => ({ l, s, i })).filter(x => x.s.fp && x.i < (seen[l.id] || 0)));
  const cards = pool.length ? pool : live[0].steps.map((s, i) => ({ l: live[0], s, i })).filter(x => x.s.fp);
  let k = Math.floor(Math.random() * cards.length), shown = false, got = 0, tries = 0;
  const draw = () => {
    const c = cards[k];
    main.innerHTML = `<div class="kicker">Review cards · ${pool.length ? "from steps you've done" : "start a lesson to build your deck"}</div>
      <h1>Can you explain it?</h1>
      <p class="cap">Read the question, answer out loud, then flip. Saying it in your own words is what makes it stick.</p>
      <div class="card ${shown ? "flip" : ""}">
        <div class="kicker">${esc(c.l.title)}</div><h2>${c.s.t}</h2>
        ${shown ? `<div class="fp"><b>First principle</b>${c.s.fp}</div><p class="take">${c.s.k || ""}</p>` : `<p class="cap">What is the rule behind this, and why?</p>`}
        <div class="ctrl">${shown ? `<button class="btn pri" id="rv-y">I knew it</button><button class="btn" id="rv-n">Not yet</button>${link(`#${c.l.id}-${c.i + 1}`, "Open the step")}` : `<button class="btn pri" id="rv-f">Flip card</button>`}</div>
      </div>
      <p class="cap">${got} of ${tries} known this session · ${cards.length} cards in your deck</p>`;
    $("#rv-f") && ($("#rv-f").onclick = () => { shown = true; draw(); });
    const nx = ok => { tries++; if (ok) got++; shown = false; k = (k + 1 + Math.floor(Math.random() * Math.max(1, cards.length - 1))) % cards.length; draw(); };
    $("#rv-y") && ($("#rv-y").onclick = () => nx(1));
    $("#rv-n") && ($("#rv-n").onclick = () => nx(0));
  };
  draw();
};

const glossary = () => {
  crumb.textContent = "Glossary";
  const rows = Object.entries(GLOSSARY).map(([k, d]) => [k.split("|").join(" / "), d]).sort((a, b) => a[0].localeCompare(b[0], "en", { sensitivity: "base" }));
  main.innerHTML = `<div class="kicker">Plain words</div><h1>Glossary</h1>
    <label class="rng" style="max-width:420px">Search <input id="gq" type="search" placeholder="e.g. shuffle" style="font-size:16px;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--panel)"></label>
    <dl class="gloss" id="gl"></dl>`;
  const draw = () => {
    const q = $("#gq").value.trim().toLowerCase();
    $("#gl").innerHTML = rows.filter(([k, d]) => !q || (k + " " + d).toLowerCase().includes(q)).map(([k, d]) => `<div><dt>${esc(k)}</dt><dd>${esc(d)}</dd></div>`).join("") || `<p class="cap">No match.</p>`;
  };
  $("#gq").oninput = draw; draw();
};

// Called by the quiz when every question is answered
window.onQuizDone = (id, score, of) => {
  const first = st.quiz[id] == null;
  st.quiz[id] = Math.max(st.quiz[id] ?? 0, score); save();
  const l = live.find(x => x.id === id), nextL = live[live.indexOf(l) + 1];
  const box = document.createElement("div"); box.className = "done-box";
  box.innerHTML = `<h3>Lesson complete</h3><p>${score} of ${of} right${first ? ` · +${score * 10} points` : ""} · ${streak()}-day streak</p>
    <div class="ctrl">${nextL ? link(`#${nextL.id}-1`, `Next: ${esc(nextL.title)} →`, 1) : link("#home", "Back to course map", 1)}${link("#review", "Review cards")}</div>`;
  stage?.append(box);
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  pill();
};

const route = () => {
  stopStage();
  const r = parse(), h = location.hash.slice(1);
  const page = r ? "lesson" : h === "review" ? "review" : h === "glossary" ? "glossary" : "home";
  if (r) lesson(r); else if (page === "review") review(); else if (page === "glossary") glossary(); else home();
  drawSide(r, page);
  pill();
  side.classList.remove("open");
  window.scrollTo(0, 0);
};

$("#menu").onclick = () => side.classList.toggle("open");
addEventListener("hashchange", route);
addEventListener("keydown", e => {
  if (e.target.closest("input,textarea")) return;
  const r = parse(); if (!r) return;
  if (e.key === "ArrowRight") $(".pager .pri")?.click();
  if (e.key === "ArrowLeft" && r.i > 0) location.hash = `${r.l.id}-${r.i}`;
});
route();
}
