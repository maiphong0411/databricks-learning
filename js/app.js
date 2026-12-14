// Router + rendering. URLs: #home, or #<lesson>-<step> e.g. #why-3
{
const $ = s => document.querySelector(s);
const side = $("#side"), main = $("#main"), crumb = $("#crumb");
const lessons = COURSE.flatMap(m => m.lessons.map(l => ({ ...l, mod: m.name })));
const live = lessons.filter(l => l.steps);

let seen = {};
try { seen = JSON.parse(localStorage.getItem("dbx-seen") || "{}"); } catch (e) {}
const save = () => { try { localStorage.setItem("dbx-seen", JSON.stringify(seen)); } catch (e) {} };

const parse = () => {
  const m = location.hash.slice(1).match(/^([a-z]+)-(\d+)$/);
  const l = m && live.find(x => x.id === m[1]);
  if (!l) return null;
  return { l, i: Math.min(Math.max(+m[2], 1), l.steps.length) - 1 };
};

const drawSide = r => {
  side.innerHTML = `<a href="#home" class="${r ? "" : "on"}"><span class="dot" style="border-color:var(--ink)"></span>Course map</a>` +
    COURSE.map(m => `<h4>${m.name}</h4>` + m.lessons.map(l => {
      const n = l.steps?.length, s = seen[l.id] || 0;
      const cls = [!n ? "soon" : "live", n && s >= n ? "done" : "", r && r.l.id === l.id ? "on" : ""].join(" ");
      return `<a class="${cls}" href="${n ? "#" + l.id + "-1" : "#home"}"><span class="dot"></span>${l.title}<small>${n ? s + "/" + n : "soon"}</small></a>`;
    }).join("")).join("");
};

let stage = null;
const stopStage = () => { stage?._stop?.(); stage = null; };

const home = () => {
  crumb.textContent = "";
  main.innerHTML = `<section class="hero">
      <div><div class="kicker">A free visual course</div>
        <h1>Learn Databricks by watching it work</h1>
        <p>Every idea starts from a simple problem, then you see the fix move: data splitting across machines, Spark shuffling rows, Delta Lake writing its log. No setup, no account.</p>
        <div class="ctrl"><a class="btn pri" style="display:inline-flex;align-items:center;text-decoration:none" href="#why-1">Start lesson 1</a>
        <span class="cap">${live.reduce((a, l) => a + l.steps.length, 0)} interactive steps live · ${lessons.length} lessons planned</span></div></div>
      <div class="stage" id="stage" style="position:static"></div>
    </section>
    <h2>Course map</h2>
    <div class="mods">${COURSE.map(m => `<div class="mod"><h3>${m.name}</h3><p>${m.blurb}</p><ol>` +
      m.lessons.map(l => l.steps ? `<li><a href="#${l.id}-1">${l.title}</a> <span>· ${l.steps.length} steps</span></li>` : `<li>${l.title}<span class="tag">soon</span></li>`).join("") +
      `</ol></div>`).join("")}</div>`;
  stage = $("#stage");
  DIAGRAMS.platform(stage);
};

const lesson = ({ l, i }) => {
  const s = l.steps[i], n = l.steps.length;
  seen[l.id] = Math.max(seen[l.id] || 0, i + 1); save();
  crumb.textContent = `${l.mod} · ${l.title}`;
  const at = live.indexOf(l), nextL = live[at + 1];
  const next = i < n - 1 ? `#${l.id}-${i + 2}` : nextL ? `#${nextL.id}-1` : "#home";
  const prev = i > 0 ? `#${l.id}-${i}` : null;
  main.innerHTML = `<div class="step">
      <div class="text"><div class="kicker">${l.title} · step ${i + 1} of ${n}</div><h1>${s.t}</h1>
        ${s.p.map(p => `<p>${p}</p>`).join("")}
        ${s.fp ? `<div class="fp"><b>First principle</b>${s.fp}</div>` : ""}
        ${s.k ? `<p class="take">${s.k}</p>` : ""}</div>
      <div class="stage" id="stage"></div>
    </div>
    <div class="pager">
      <a class="btn" style="display:inline-flex;align-items:center;text-decoration:none;${prev ? "" : "visibility:hidden"}" href="${prev || "#"}">← Back</a>
      <div class="dots">${l.steps.map((_, j) => `<a href="#${l.id}-${j + 1}" aria-label="Step ${j + 1}" class="${j === i ? "on" : j < (seen[l.id] || 0) ? "seen" : ""}"></a>`).join("")}</div>
      <a class="btn pri" style="display:inline-flex;align-items:center;text-decoration:none" href="${next}">${i < n - 1 ? "Next →" : nextL ? "Next lesson →" : "Finish"}</a>
    </div>`;
  stage = $("#stage");
  DIAGRAMS[s.d](stage, s.quiz);
};

const route = () => {
  stopStage();
  const r = parse();
  r ? lesson(r) : home();
  drawSide(r);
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
