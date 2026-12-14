// Each diagram is a function(el) that draws into el (the stage) and wires its own controls.
// If it starts timers it stores a cleanup in el._stop.
{
const C = { hot: "var(--hot)", blue: "var(--blue)", green: "var(--green)", yellow: "var(--yellow)", violet: "var(--violet)", line: "var(--line)", muted: "var(--muted)", ink: "var(--ink)", p2: "var(--panel2)" };
const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" role="img">${inner}</svg>`;
const fmtT = s => s < 60 ? s.toFixed(s < 10 ? 1 : 0) + " s" : s < 3600 ? (s / 60).toFixed(1) + " min" : s < 86400 * 2 ? (s / 3600).toFixed(1) + " h" : (s / 86400).toFixed(1) + " days";
const fmtB = mb => mb >= 1e6 ? mb / 1e6 + " TB" : mb / 1e3 + " GB";
const replay = (el, fn) => `<button class="btn" data-replay>Replay</button>`;
const bindReplay = (el, fn) => el.querySelector("[data-replay]")?.addEventListener("click", () => fn(el));
const server = (x, y, w, h, label, color = C.line, cls = "") =>
  `<g class="${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="box" style="stroke:${color}"/>` +
  [0, 1, 2].map(i => `<line x1="${x + 10}" x2="${x + w - 10}" y1="${y + 14 + i * 10}" y2="${y + 14 + i * 10}" stroke="${C.line}" stroke-width="3" stroke-linecap="round"/>`).join("") +
  `<circle cx="${x + w - 14}" cy="${y + h - 12}" r="3.5" fill="${color === C.line ? C.green : color}"/>` +
  `<text x="${x + w / 2}" y="${y + h + 16}" text-anchor="middle" class="tm">${label}</text></g>`;

const D = window.DIAGRAMS = {};

/* ---------- 1. one machine vs many ---------- */
D.oneMachine = el => {
  const sizes = [1e4, 1e5, 1e6, 1e7, 1e8];               // MB
  const ms = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  el.innerHTML = `
    <div class="read"><div>Data<strong id="om-s"></strong></div><div>Machines<strong id="om-m"></strong></div><div>Time to read once<strong id="om-t" style="color:var(--hot2)"></strong></div></div>
    <div class="grid-m" id="om-g">${"<i></i>".repeat(100)}</div>
    <div class="cap">Each square is one machine reading at 200 MB/s (up to 100 shown).</div>
    <div style="margin-top:12px;font-size:13px;color:var(--muted)">Time compared with one machine</div>
    <div class="bar"><i id="om-b"></i></div>
    <div class="ctrl">
      <label class="rng">Data size <input id="om-size" type="range" min="0" max="4" value="3"></label>
      <label class="rng">Machines <input id="om-mach" type="range" min="0" max="9" value="0"></label>
    </div>`;
  const draw = () => {
    const s = sizes[+el.querySelector("#om-size").value], m = ms[+el.querySelector("#om-mach").value];
    el.querySelector("#om-s").textContent = fmtB(s);
    el.querySelector("#om-m").textContent = m;
    el.querySelector("#om-t").textContent = fmtT(s / (200 * m));
    el.querySelectorAll("#om-g i").forEach((c, i) => c.classList.toggle("on", i < m));
    el.querySelector("#om-b").style.width = Math.max(0.6, 100 / m) + "%";
  };
  el.querySelectorAll("input").forEach(i => i.addEventListener("input", draw));
  draw();
};

/* ---------- 2. split the file ---------- */
D.split = el => {
  const cols = [C.hot, C.blue, C.green, C.yellow, C.violet, C.hot, C.blue, C.green];
  const stripes = cols.map((c, i) => `<rect x="30" y="${50 + i * 26}" width="110" height="22" rx="3" fill="${c}" opacity=".85"/>`).join("");
  const workers = cols.map((c, i) => {
    const x = 300 + (i % 4) * 82, y = 40 + Math.floor(i / 4) * 130, d = 0.3 + i * 0.12;
    return `<path d="M140 ${61 + i * 26} C 220 ${61 + i * 26}, 220 ${y + 30}, ${x} ${y + 30}" fill="none" stroke="${c}" stroke-width="1.5" stroke-dasharray="4 4" class="fade" style="animation-delay:${d}s"/>
      <g class="pop" style="animation-delay:${d}s">${server(x, y, 66, 62, "worker " + (i + 1), c)}
      <rect x="${x + 8}" y="${y + 66 + 22}" width="50" height="6" rx="3" fill="${C.p2}"/>
      <rect x="${x + 8}" y="${y + 66 + 22}" width="0" height="6" rx="3" fill="${c}"><animate attributeName="width" from="0" to="50" dur="1.6s" begin="${1.4 + i * 0.05}s" fill="freeze"/></rect></g>`;
  }).join("");
  el.innerHTML = svg(640, 320, `
    <text x="85" y="34" text-anchor="middle" class="t">10 TB file</text>${stripes}
    <text x="85" y="282" text-anchor="middle" class="tm">8 partitions</text>${workers}
    <text x="460" y="310" text-anchor="middle" class="tb fade" style="animation-delay:3.1s">14 h → 1.7 h with 8 workers</text>`) +
    `<div class="ctrl">${replay()}</div>`;
  bindReplay(el, D.split);
};

/* ---------- 3. driver and executors ---------- */
D.driverExec = (el, dead = -1) => {
  const xs = [60, 210, 360, 510];
  let dots = "";
  xs.forEach((x, i) => {
    const tgt = i === dead ? xs[(i + 1) % 4] : x;            // dead executor's tasks are re-sent to a neighbour
    for (let k = 0; k < 2; k++) {
      const b = (i * 0.4 + k * 0.9).toFixed(2);
      dots += `<circle r="6" fill="${C.hot}" opacity="0"><set attributeName="opacity" to="1" begin="${b}s"/><animateMotion dur="1.8s" begin="${b}s" repeatCount="indefinite" path="M320 90 L${tgt + 35} 230"/></circle>`;
      dots += `<circle r="5" fill="${C.green}" opacity="0"><set attributeName="opacity" to="1" begin="${(+b + 0.9).toFixed(2)}s"/><animateMotion dur="1.8s" begin="${(+b + 0.9).toFixed(2)}s" repeatCount="indefinite" path="M${tgt + 35} 230 L320 90"/></circle>`;
    }
  });
  const ex = xs.map((x, i) => i === dead
    ? `<g>${server(x, 230, 70, 60, "executor " + (i + 1) + " — lost", C.hot)}<path d="M${x + 15} 245 l40 30 M${x + 55} 245 l-40 30" stroke="${C.hot}" stroke-width="4"/></g>`
    : server(x, 230, 70, 60, "executor " + (i + 1), C.blue)).join("");
  el.innerHTML = svg(640, 320, `
    <rect x="250" y="20" width="140" height="70" rx="10" class="box" style="stroke:var(--hot)"/>
    <text x="320" y="50" text-anchor="middle" class="tb">Driver</text>
    <text x="320" y="70" text-anchor="middle" class="tm">plans · schedules</text>
    ${xs.map(x => `<line x1="320" y1="90" x2="${x + 35}" y2="230" stroke="${C.line}" stroke-width="1.5"/>`).join("")}
    ${dots}${ex}
    <circle cx="470" cy="40" r="6" fill="${C.hot}"/><text x="482" y="44" class="tm">task</text>
    <circle cx="530" cy="40" r="5" fill="${C.green}"/><text x="542" y="44" class="tm">result</text>`) +
    `<div class="ctrl"><button class="btn pri" id="de-kill">${dead < 0 ? "Lose executor 3" : "Bring it back"}</button>
     <span class="cap">${dead < 0 ? "What happens when a machine dies?" : "The driver re-sends its tasks to a healthy executor. The job still finishes."}</span></div>`;
  el.querySelector("#de-kill").onclick = () => D.driverExec(el, dead < 0 ? 2 : -1);
};

/* ---------- 4. storage vs compute ---------- */
D.storageCompute = el => {
  let on = false, sc = 0, cc = 0;
  const draw = () => {
    el.querySelector("#sc-svg").innerHTML = `
      ${on ? [0, 1, 2, 3].map(i => `<g class="rise" style="animation-delay:${i * 0.08}s">${server(150 + i * 90, 30, 70, 58, "node " + (i + 1), C.blue)}</g>`).join("") +
        [0, 1, 2, 3].map(i => `<circle r="5" fill="${C.blue}" opacity="0"><set attributeName="opacity" to="1" begin="${i * 0.3}s"/><animateMotion dur="1.2s" begin="${i * 0.3}s" repeatCount="indefinite" path="M320 220 L${185 + i * 90} 92"/></circle>`).join("")
      : `<text x="320" y="70" text-anchor="middle" class="tm">no cluster running — nothing to pay for</text>`}
      <ellipse cx="320" cy="270" rx="250" ry="22" fill="${C.p2}" stroke="${C.green}" stroke-width="1.5"/>
      <rect x="70" y="200" width="500" height="70" fill="${C.p2}"/>
      <line x1="70" y1="200" x2="70" y2="270" stroke="${C.green}" stroke-width="1.5"/><line x1="570" y1="200" x2="570" y2="270" stroke="${C.green}" stroke-width="1.5"/>
      <ellipse cx="320" cy="200" rx="250" ry="22" fill="var(--panel)" stroke="${C.green}" stroke-width="1.5"/>
      <text x="320" y="205" text-anchor="middle" class="tb">Object storage</text>
      <text x="320" y="250" text-anchor="middle" class="tm">always on · data stays when clusters vanish</text>`;
    el.querySelector("#sc-btn").textContent = on ? "Stop cluster" : "Start cluster";
  };
  el.innerHTML = `<svg viewBox="0 0 640 300" id="sc-svg"></svg>
    <div class="read"><div>Storage bill<strong id="sc-s">$0.00</strong></div><div>Compute bill<strong id="sc-c" style="color:var(--blue)">$0.00</strong></div></div>
    <div class="ctrl"><button class="btn pri" id="sc-btn"></button><span class="cap">Illustrative prices, one second = one hour.</span></div>`;
  el.querySelector("#sc-btn").onclick = () => { on = !on; draw(); };
  const t = setInterval(() => {
    sc += 0.03; if (on) cc += 4;
    el.querySelector("#sc-s").textContent = "$" + sc.toFixed(2);
    el.querySelector("#sc-c").textContent = "$" + cc.toFixed(2);
  }, 1000);
  el._stop = () => clearInterval(t);
  draw();
};

/* ---------- 5. broken lake ---------- */
D.brokenLake = (el, mode = "ok") => {
  const n = mode === "ok" ? 4 : 2;
  const files = [0, 1, 2, 3].map(i => {
    const x = 60 + i * 72, d = 0.4 + i * 0.6;
    return `<rect x="${x}" y="90" width="56" height="70" rx="6" fill="none" stroke="${C.line}" stroke-dasharray="4 4"/>` +
      (i < n ? `<g class="pop" style="animation-delay:${d}s"><rect x="${x}" y="90" width="56" height="70" rx="6" fill="${C.p2}" stroke="${C.blue}"/>
       <text x="${x + 28}" y="130" text-anchor="middle" class="tm">part-${i}</text></g>` : "");
  }).join("");
  const crash = mode === "ok" ? "" :
    `<g class="pop" style="animation-delay:1.7s"><path d="M210 40 l-18 34 h16 l-12 30 l34 -42 h-16 l12 -22z" fill="${C.hot}"/><text x="250" y="66" class="t" style="fill:var(--hot2)">job crashed</text></g>`;
  const verdict = mode === "ok" ? `<text x="520" y="200" text-anchor="middle" class="t" style="fill:var(--green)">1,000 rows ✓</text>`
    : `<text x="520" y="200" text-anchor="middle" class="t" style="fill:var(--hot2)">500 rows ✗</text><text x="520" y="220" text-anchor="middle" class="tm">looks fine, is wrong</text>`;
  el.innerHTML = svg(640, 260, `
    <text x="190" y="30" text-anchor="middle" class="t">/sales/  (a folder in object storage)</text>
    <rect x="40" y="76" width="300" height="100" rx="10" fill="none" stroke="${C.line}"/>${files}${crash}
    <g class="fade" style="animation-delay:3s"><path d="M345 125 H460" stroke="${C.muted}" stroke-width="2" marker-end="url(#ah)"/>
    <circle cx="520" cy="125" r="34" class="box"/><text x="520" y="122" text-anchor="middle" class="t">reader</text><text x="520" y="138" text-anchor="middle" class="tm">SUM(*)</text>${verdict}</g>
    <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${C.muted}"/></marker></defs>`) +
    `<div class="ctrl"><button class="btn" id="bl-ok">Write succeeds</button><button class="btn pri" id="bl-x">Write crashes midway</button></div>`;
  el.querySelector("#bl-ok").onclick = () => D.brokenLake(el, "ok");
  el.querySelector("#bl-x").onclick = () => D.brokenLake(el, "crash");
};

/* ---------- 6. delta log ---------- */
D.deltaLog = el => {
  const st = { v: 1, files: [{ id: 1, a: 0 }, { id: 2, a: 0 }, { id: 3, a: 1 }], log: ["add part-1, part-2", "add part-3"], read: 1, next: 4 };
  const draw = () => {
    const vis = f => !f.orphan && f.a <= st.read && (f.r == null || f.r > st.read);
    const files = st.files.map((f, i) => {
      const x = 30 + (i % 5) * 62, y = 70 + Math.floor(i / 5) * 84, on = vis(f);
      const col = f.orphan ? C.muted : on ? C.blue : C.line;
      return `<g class="${f.fresh ? "pop" : ""}"><rect x="${x}" y="${y}" width="50" height="62" rx="6" fill="${on ? C.p2 : "none"}" stroke="${col}" ${f.orphan ? 'stroke-dasharray="4 3"' : ""}/>
        <text x="${x + 25}" y="${y + 36}" text-anchor="middle" class="tm" style="${on ? "fill:var(--ink)" : ""}">p${f.id}</text></g>`;
    }).join("");
    const log = st.log.map((l, i) => `<g class="${i === st.log.length - 1 && st.fresh ? "pop" : ""}">
      <rect x="360" y="${56 + i * 34}" width="270" height="28" rx="6" fill="${i === st.read ? "var(--hot)" : C.p2}" stroke="${i <= st.read ? C.hot : C.line}"/>
      <text x="370" y="${75 + i * 34}" class="tm" style="${i === st.read ? "fill:#fff" : ""}">${String(i).padStart(3, "0")}.json  ${l}</text></g>`).join("");
    el.querySelector("#dl-svg").innerHTML = `
      <text x="30" y="40" class="t">data files (Parquet)</text><text x="360" y="40" class="t">_delta_log/</text>${files}${log}
      <text x="30" y="${84 + Math.ceil(st.files.length / 5) * 84}" class="tm">blue = visible at version ${st.read} · dashed = orphan, ignored</text>`;
    const r = el.querySelector("#dl-r"); r.max = st.log.length - 1; r.value = st.read;
    el.querySelector("#dl-rv").textContent = "version " + st.read;
    st.files.forEach(f => f.fresh = false); st.fresh = false;
  };
  const commit = (msg, apply) => { if (st.log.length >= 7) return; const v = st.log.length; apply(v); st.log.push(msg); st.read = v; st.fresh = true; draw(); };
  el.innerHTML = `<svg viewBox="0 0 640 330" id="dl-svg"></svg>
    <div class="ctrl"><button class="btn pri" id="dl-a">Append rows</button><button class="btn" id="dl-d">Update rows</button><button class="btn" id="dl-x">Crashed write</button></div>
    <div class="ctrl"><label class="rng">Time travel: read <b id="dl-rv"></b><input id="dl-r" type="range" min="0" max="1" value="1"></label></div>`;
  el.querySelector("#dl-a").onclick = () => commit("add p" + st.next, v => st.files.push({ id: st.next++, a: v, fresh: true }));
  el.querySelector("#dl-d").onclick = () => commit("remove p1, add p" + st.next, v => {
    const old = st.files.find(f => !f.orphan && f.r == null); if (old) old.r = v;
    st.files.push({ id: st.next++, a: v, fresh: true }); });
  el.querySelector("#dl-x").onclick = () => { if (st.files.length < 15) { st.files.push({ id: st.next++, a: 99, orphan: true, fresh: true }); draw(); } };
  el.querySelector("#dl-r").oninput = e => { st.read = +e.target.value; draw(); };
  draw();
};

/* ---------- 7. lakehouse comparison ---------- */
D.lakehouse = el => {
  const rows = ["Cheap storage", "Open file formats", "ACID transactions", "Fast SQL / BI", "ML on raw data"];
  const cols = [["Warehouse", [0, 0, 1, 1, 0]], ["Data lake", [1, 1, 0, 0, 1]], ["Lakehouse", [1, 1, 1, 1, 1]]];
  let g = rows.map((r, i) => `<text x="20" y="${98 + i * 40}" class="t">${r}</text>`).join("");
  cols.forEach(([name, v], c) => {
    const x = 270 + c * 130;
    g += `<rect x="${x - 55}" y="40" width="110" height="${rows.length * 40 + 40}" rx="12" fill="${c === 2 ? "color-mix(in srgb,var(--hot) 12%,transparent)" : "none"}" stroke="${c === 2 ? C.hot : C.line}"/>
      <text x="${x}" y="66" text-anchor="middle" class="tb">${name}</text>`;
    v.forEach((ok, i) => {
      const d = (0.2 + c * 0.5 + i * 0.1).toFixed(2), y = 93 + i * 40;
      g += ok ? `<path class="pop" style="animation-delay:${d}s" d="M${x - 9} ${y} l6 6 l12 -13" fill="none" stroke="${C.green}" stroke-width="3.5" stroke-linecap="round"/>`
              : `<path class="pop" style="animation-delay:${d}s" d="M${x - 7} ${y - 7} l14 14 M${x + 7} ${y - 7} l-14 14" stroke="${C.muted}" stroke-width="3" stroke-linecap="round"/>`;
    });
  });
  el.innerHTML = svg(640, 290, g) + `<div class="ctrl">${replay()}</div>`;
  bindReplay(el, D.lakehouse);
};

/* ---------- 8. platform stack ---------- */
D.platform = el => {
  const L = [["Your cloud storage", "S3 · ADLS · GCS", "cost", C.green], ["Delta Lake", "reliable tables", "reliability", C.blue],
    ["Spark + Photon", "parallel compute", "time", C.hot], ["Unity Catalog", "access · lineage", "access", C.violet],
    ["Workspace", "notebooks · SQL · jobs · ML", "people", C.yellow]];
  const g = L.map(([n, s, p, c], i) => {
    const y = 250 - i * 52, d = (i * 0.35).toFixed(2);
    return `<g class="rise" style="animation-delay:${d}s"><rect x="40" y="${y}" width="400" height="44" rx="10" fill="${C.p2}" stroke="${c}" stroke-width="2"/>
      <rect x="40" y="${y}" width="8" height="44" rx="4" fill="${c}"/>
      <text x="64" y="${y + 27}" class="tb">${n}</text><text x="425" y="${y + 27}" text-anchor="end" class="tm">${s}</text>
      <text x="470" y="${y + 27}" class="tm">solves: <tspan style="fill:${c};font-weight:600">${p}</tspan></text></g>`;
  }).join("");
  el.innerHTML = svg(640, 310, g) + `<div class="ctrl">${replay()}</div>`;
  bindReplay(el, D.platform);
};

/* ---------- Spark: partitions vs cores ---------- */
D.partitions = el => {
  el.innerHTML = `<div class="read"><div>Running at once<strong id="pt-r"></strong></div><div>Waves<strong id="pt-w"></strong></div><div>Idle cores<strong id="pt-i" style="color:var(--hot2)"></strong></div></div>
    <div id="pt-l" style="display:grid;gap:5px;margin:14px 0"></div>
    <div class="ctrl"><label class="rng">Partitions <b id="pt-pv"></b><input id="pt-p" type="range" min="1" max="32" value="6"></label>
    <label class="rng">Cores <b id="pt-cv"></b><input id="pt-c" type="range" min="1" max="12" value="8"></label></div>`;
  const draw = () => {
    const p = +el.querySelector("#pt-p").value, c = +el.querySelector("#pt-c").value, w = Math.ceil(p / c);
    el.querySelector("#pt-pv").textContent = p; el.querySelector("#pt-cv").textContent = c;
    el.querySelector("#pt-r").textContent = Math.min(p, c);
    el.querySelector("#pt-w").textContent = w;
    el.querySelector("#pt-i").textContent = Math.max(0, c - p);
    el.querySelector("#pt-l").innerHTML = Array.from({ length: c }, (_, k) => {
      const mine = Array.from({ length: w }, (_, j) => j * c + k < p);
      return `<div style="display:flex;gap:4px;align-items:center"><span style="width:58px;font:12px var(--mono);color:var(--muted)">core ${k + 1}</span>` +
        (mine.some(Boolean) ? mine.map(m => `<i style="flex:0 0 34px;height:16px;border-radius:4px;background:${m ? "var(--hot)" : "transparent"}"></i>`).join("")
          : `<span style="font-size:12px;color:var(--muted)">idle</span>`) + `</div>`;
    }).join("");
  };
  el.querySelectorAll("input").forEach(i => i.addEventListener("input", draw));
  draw();
};

/* ---------- Spark: lazy evaluation ---------- */
D.lazy = el => {
  const code = [["spark.read.table(\"sales\")", "Scan sales", 0], [".filter(\"country = 'VN'\")", "Filter country", 0],
    [".select(\"amount\")", "Project amount", 0], [".count()", "count  ← action", 1]];
  let n = 0;
  const draw = () => {
    const ran = n === code.length;
    const lines = code.map(([c], i) => `<div style="font:14px var(--mono);padding:3px 8px;border-radius:6px;${i < n ? "" : "opacity:.3"};${i === n - 1 ? "background:var(--panel2)" : ""}">${c}</div>`).join("");
    const nodes = code.slice(0, n).map(([, l, act], i) => {
      const y = 230 - i * 56, d = ran ? (i * 0.35).toFixed(2) : 0;
      return `<g class="${i === n - 1 && !ran ? "pop" : ""}"><rect x="380" y="${y}" width="220" height="40" rx="8" fill="${C.p2}" stroke="${act ? C.hot : C.muted}" stroke-dasharray="${ran ? "0" : "5 4"}"/>
        ${ran ? `<rect x="380" y="${y}" width="220" height="40" rx="8" fill="var(--hot)" opacity="0"><animate attributeName="opacity" to=".25" dur=".3s" begin="${d}s" fill="freeze"/></rect>` : ""}
        <text x="490" y="${y + 25}" text-anchor="middle" class="t">${l}</text>${i ? `<line x1="490" y1="${y + 40}" x2="490" y2="${y + 56}" stroke="${C.muted}" stroke-width="2"/>` : ""}</g>`;
    }).join("");
    el.querySelector("#lz").innerHTML = `<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:4px;margin-bottom:8px">${lines}</div>` +
      svg(640, 290, `<text x="490" y="22" text-anchor="middle" class="tm">query plan</text>${nodes}
        <text x="30" y="160" class="tb">${ran ? "Ran!" : "Data read so far:"}</text>
        <text x="30" y="200" class="tb" style="font-size:30px;fill:${ran ? "var(--hot2)" : "var(--ink)"}">${ran ? "1 column" : "0 bytes"}</text>
        ${ran ? `<text x="30" y="226" class="tm">optimizer pushed the filter into the scan</text><text x="30" y="244" class="tm">and read only the column it needs</text>` : ""}`);
    el.querySelector("#lz-b").textContent = ran ? "Start over" : n === code.length - 1 ? "Call the action" : "Add next line";
  };
  el.innerHTML = `<div id="lz"></div><div class="ctrl"><button class="btn pri" id="lz-b"></button></div>`;
  el.querySelector("#lz-b").onclick = () => { n = n === code.length ? 0 : n + 1; draw(); };
  draw();
};

/* ---------- Spark: shuffle ---------- */
D.shuffle = (el, wide = true) => {
  const keys = [C.hot, C.blue, C.green];
  const rows = [[0, 1, 2, 0, 1], [2, 2, 0, 1, 0], [1, 0, 2, 1, 2]];
  let g = "";
  const slot = [0, 0, 0];
  [0, 1, 2].forEach(e => {
    g += `<rect x="30" y="${30 + e * 90}" width="150" height="70" rx="10" class="box"/><text x="105" y="${48 + e * 90}" text-anchor="middle" class="tm">executor ${e + 1}</text>`;
    g += `<rect x="460" y="${30 + e * 90}" width="150" height="70" rx="10" class="box" style="stroke:${wide ? keys[e] : C.line}"/><text x="535" y="${48 + e * 90}" text-anchor="middle" class="tm">${wide ? "owns key " + "ABC"[e] : "executor " + (e + 1)}</text>`;
  });
  [0, 1, 2].forEach(e => rows[e].forEach((k, i) => {
    const x0 = 50 + i * 26, y0 = 72 + e * 90, dest = wide ? k : e, s = slot[dest]++;
    const x1 = 474 + (s % 6) * 22, y1 = 64 + dest * 90 + Math.floor(s / 6) * 18;
    const b = (0.3 + (e * 5 + i) * 0.08).toFixed(2);
    g += `<circle cx="${x0}" cy="${y0}" r="8" fill="${keys[k]}" opacity=".3"/>
      <circle r="8" fill="${keys[k]}" opacity="0"><set attributeName="opacity" to="1" begin="${b}s"/><animateMotion dur="1.4s" begin="${b}s" fill="freeze" path="M${x0} ${y0} C 320 ${y0}, 320 ${y1}, ${x1} ${y1}"/></circle>`;
  }));
  g += wide ? `<text x="320" y="300" text-anchor="middle" class="t" style="fill:var(--hot2)">every row crosses the network</text>`
            : `<text x="320" y="300" text-anchor="middle" class="t" style="fill:var(--green)">rows stay on their machine</text>`;
  el.innerHTML = svg(640, 310, g) +
    `<div class="ctrl"><button class="btn ${wide ? "pri" : ""}" id="sh-w">groupBy key (wide)</button><button class="btn ${wide ? "" : "pri"}" id="sh-n">filter (narrow)</button></div>`;
  el.querySelector("#sh-w").onclick = () => D.shuffle(el, true);
  el.querySelector("#sh-n").onclick = () => D.shuffle(el, false);
};


/* ---------- Parquet: rows vs columns ---------- */
D.rowcol = (el, _, lay = "row", qy = "sum") => {
  const cols = [["id", "blue"], ["name", "violet"], ["country", "green"], ["amount", "hot"]];
  const rows = [[1, "Lan", "VN", 30], [2, "Tom", "US", 12], [3, "Mai", "VN", 45], [4, "Ana", "BR", 8], [5, "Ken", "JP", 21], [6, "Bao", "VN", 17]];
  const need = qy === "sum" ? [3] : qy === "cnt" ? [2] : [0, 1, 2, 3];
  const cells = lay === "row" ? rows.flatMap((r, ri) => r.map((v, ci) => [v, ci])) : cols.flatMap((_, ci) => rows.map(r => [r[ci], ci]));
  // Row layout: values of one column are scattered, so the engine must read every block. Column layout: read only needed columns.
  const read = ([, ci]) => lay === "row" || need.includes(ci);
  const n = cells.filter(read).length;
  el.innerHTML = `<div class="cap">The same 6-row table, as bytes on disk:</div>
    <div class="strip">${cells.map((c, i) => `<i class="${read(c) ? "rd" : ""}" style="--c:var(--${cols[c[1]][1]});animation-delay:${i * 0.03}s">${c[0]}</i>`).join("")}</div>
    <div class="legend">${cols.map(([c, k]) => `<span style="--c:var(--${k})">${c}</span>`).join("")}</div>
    <div class="read"><div>Values read<strong style="color:var(--hot2)">${n} of 24</strong></div><div>Layout<strong style="font-size:18px">${lay === "row" ? "row by row (CSV)" : "column by column (Parquet)"}</strong></div></div>
    <div class="ctrl"><button class="btn ${lay === "row" ? "pri" : ""}" data-l="row">Row file</button><button class="btn ${lay === "col" ? "pri" : ""}" data-l="col">Column file</button></div>
    <div class="ctrl"><button class="btn ${qy === "sum" ? "pri" : ""}" data-q="sum">SUM(amount)</button><button class="btn ${qy === "cnt" ? "pri" : ""}" data-q="cnt">COUNT by country</button><button class="btn ${qy === "all" ? "pri" : ""}" data-q="all">SELECT *</button></div>`;
  el.querySelectorAll("[data-l]").forEach(b => b.onclick = () => D.rowcol(el, _, b.dataset.l, qy));
  el.querySelectorAll("[data-q]").forEach(b => b.onclick = () => D.rowcol(el, _, lay, b.dataset.q));
};

/* ---------- DBU cost calculator ---------- */
D.dbu = el => {
  const types = [["Small", 1], ["Medium", 2], ["Large", 4]];
  el.innerHTML = `<div class="read"><div>DBUs / month<strong id="db-u"></strong></div><div>Bill / month<strong id="db-c" style="color:var(--hot2)"></strong></div></div>
    <div class="bars" style="margin:14px 0" id="db-b"></div>
    <div class="ctrl"><label class="rng">Workers <b id="db-nv"></b><input id="db-n" type="range" min="1" max="20" value="4"></label>
    <label class="rng">Busy hours a day <b id="db-hv"></b><input id="db-h" type="range" min="1" max="24" value="3"></label></div>
    <div class="ctrl"><label class="rng">Machine size <b id="db-tv"></b><input id="db-t" type="range" min="0" max="2" value="1"></label>
    <label class="rng">Auto-terminate when idle <b id="db-av"></b><input id="db-a" type="range" min="0" max="1" value="1"></label></div>
    <p class="cap">Illustrative: 1 DBU per hour per size step, $0.30 per DBU, 30 days, driver not counted. Real rates depend on cloud, plan and compute type, and classic compute adds the cloud's own machine bill.</p>`;
  const v = id => +el.querySelector(id).value;
  const draw = () => {
    const n = v("#db-n"), h = v("#db-h"), [tn, rate] = types[v("#db-t")], auto = v("#db-a");
    const billed = auto ? h : 24, dbu = n * rate * billed * 30, cost = dbu * 0.3, ideal = n * rate * h * 30 * 0.3;
    el.querySelector("#db-nv").textContent = n; el.querySelector("#db-hv").textContent = h + " h";
    el.querySelector("#db-tv").textContent = `${tn} (${rate} DBU/h)`; el.querySelector("#db-av").textContent = auto ? "on" : "off: runs 24 h";
    el.querySelector("#db-u").textContent = Math.round(dbu).toLocaleString("en");
    el.querySelector("#db-c").textContent = "$" + Math.round(cost).toLocaleString("en");
    const mx = n * rate * 24 * 30 * 0.3;
    el.querySelector("#db-b").innerHTML = [["Paying for work", ideal, "green"], ["Paying for idle", cost - ideal, "hot"]].map(([l, x, c]) =>
      `<div class="brow"><span>${l}</span><div class="bar"><i style="width:${Math.max(0.5, x / mx * 100)}%;background:var(--${c})"></i></div><b>$${Math.round(x).toLocaleString("en")}</b></div>`).join("");
  };
  el.querySelectorAll("input").forEach(i => i.addEventListener("input", draw));
  draw();
};

/* ---------- vectors: meaning as position ---------- */
D.vectors = (el, _, at = -1) => {
  const pts = [["dog", 90, 70, "green"], ["puppy", 120, 105, "green"], ["cat", 60, 120, "green"], ["kitten", 95, 150, "green"],
    ["pizza", 480, 70, "yellow"], ["pho", 530, 120, "yellow"], ["noodles", 450, 130, "yellow"],
    ["Spark", 300, 230, "blue"], ["Delta table", 380, 270, "blue"], ["cluster", 250, 280, "blue"]];
  const qs = [["Which pet barks?", 105, 92], ["Vietnamese soup?", 500, 105], ["Where is big data processed?", 300, 265]];
  let g = "", note = "Each dot is a piece of text turned into numbers (an embedding). Similar meanings land close together.";
  pts.forEach(([w, x, y, c]) => { g += `<circle cx="${x}" cy="${y}" r="7" style="fill:var(--${c})"/><text x="${x + 11}" y="${y + 4}" class="tm" style="fill:var(--ink)">${w}</text>`; });
  if (at >= 0) {
    const [q, qx, qy] = qs[at];
    const near = pts.map(p => [p, Math.hypot(p[1] - qx, p[2] - qy)]).sort((a, b) => a[1] - b[1]).slice(0, 3);
    near.forEach(([p], i) => { g += `<line x1="${qx}" y1="${qy}" x2="${p[1]}" y2="${p[2]}" stroke="var(--hot)" stroke-width="2" stroke-dasharray="4 3" class="fade" style="animation-delay:${0.3 + i * 0.2}s"/>`; });
    g += `<g class="pop"><circle cx="${qx}" cy="${qy}" r="9" style="fill:var(--hot)"/><text x="${qx}" y="${qy - 14}" text-anchor="middle" class="t" style="fill:var(--hot2)">“${q}”</text></g>`;
    note = `Nearest 3: <b>${near.map(([p]) => p[0]).join(", ")}</b>. These are handed to the LLM as context.`;
  }
  el.innerHTML = `<svg viewBox="0 0 640 310" role="img"><text x="20" y="300" class="tm">meaning space (really ~1,000 dimensions, drawn as 2)</text>${g}</svg>
    <p class="cap note">${note}</p>
    <div class="ctrl phases">${qs.map(([q], i) => `<button class="btn ${i === at ? "pri" : ""}" data-i="${i}">Ask: ${q}</button>`).join("")}</div>`;
  el.querySelectorAll("[data-i]").forEach(b => b.onclick = () => D.vectors(el, _, +b.dataset.i));
};

/* ---------- quiz ---------- */
// Answers are shown in a stable shuffled order (seeded by the question text), so position gives nothing away.
const order = (q, n) => {
  let h = 0; for (const ch of q) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
D.quiz = (el, id) => {
  const Q = window.QUIZ[id];
  el.innerHTML = Q.map((q, i) => `<div class="q" data-i="${i}"><p>${i + 1}. ${q.q}</p>` +
    order(q.q, q.a.length).map(j => `<button data-j="${j}">${q.a[j]}</button>`).join("") + `<div class="why" hidden></div></div>`).join("") +
    `<div class="read"><div>Score<strong id="qz-s">0 / ${Q.length}</strong></div></div>`;
  let score = 0, answered = 0;
  el.querySelectorAll(".q").forEach(box => {
    const q = Q[+box.dataset.i];
    box.querySelectorAll("button").forEach(b => b.onclick = () => {
      if (box.dataset.done) return; box.dataset.done = 1;
      const j = +b.dataset.j;
      b.classList.add(j === q.c ? "ok" : "no");
      box.querySelector(`button[data-j="${q.c}"]`).classList.add("ok");
      if (j === q.c) score++;
      const w = box.querySelector(".why"); w.hidden = false; w.textContent = q.w;
      el.querySelector("#qz-s").textContent = `${score} / ${Q.length}`;
      if (++answered === Q.length) window.onQuizDone?.(id, score, Q.length);
    });
  });
};
}
