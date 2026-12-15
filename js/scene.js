// Data-driven diagrams, so most lesson steps need no custom drawing code.
//
// scene: boxes + arrows + moving dots, revealed phase by phase.
//   s = { h: 300,                                  // viewBox height (width is 640)
//         n: { id: [x, y, "label", "sub", "color", "kind", w, h] },  // x,y = centre; kind: box|db|doc|dot|text
//         e: [["from", "to", "label"]],            // arrows (drawn when both ends are visible)
//         ph: [{ b: "button", show: [ids], hide: [ids], on: [ids], e: [[...]], flow: [["from","to","color",count]], note: "..." }] }
//   A node listed in any phase's `show` starts hidden. Phases are cumulative: phase i = phases 0..i applied in order.
//
// bars: s = { unit: "min", sets: [{ b: "button", rows: [["label", value, "color"]], note: "..." }] }
{
const D = window.DIAGRAMS;
const col = c => c ? `var(--${c})` : "var(--line)";
const esc = t => String(t ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

const size = n => {
  const k = n[5] || "box", L = String(n[2] || "").length, S = String(n[3] || "").length;
  const fit = Math.max(L * 8.6 + 26, S * 7.7 + 22);
  if (k === "doc") return [Math.max(n[6] || 54, L * 8.1 + 18), n[7] || 64];
  if (k === "dot") { const d = Math.max(n[6] || 44, L * 8.4 + 16); return [d, d]; }
  if (k === "db") return [Math.max(n[6] || 150, fit), n[7] || 70];
  if (k === "text") return [n[6] || 10, 10];
  return [Math.max(n[6] || 124, fit), n[7] || (n[3] ? 54 : 42)];
};
// Point on a node's border in the direction of (tx, ty)
const edgePt = (n, tx, ty) => {
  const [w, h] = size(n), dx = tx - n[0], dy = ty - n[1];
  if (!dx && !dy) return [n[0], n[1]];
  if ((n[5] || "box") === "dot") { const l = Math.hypot(dx, dy); return [n[0] + dx / l * w / 2, n[1] + dy / l * w / 2]; }
  const s = Math.min((w / 2 + 4) / Math.abs(dx || 1e-9), (h / 2 + 4) / Math.abs(dy || 1e-9));
  return [n[0] + dx * s, n[1] + dy * s];
};

const drawNode = (n, on, fresh) => {
  const [x, y, label, sub, c, k = "box"] = n, [w, h] = size(n), cc = col(c);
  const fill = on ? `color-mix(in srgb, ${c ? cc : "var(--hot)"} 22%, var(--panel2))` : "var(--panel2)";
  const sw = on ? 3 : 1.6, cls = fresh ? "pop" : "";
  const L = (yy, cls2 = "t") => label ? `<text x="${x}" y="${yy}" text-anchor="middle" class="${cls2}">${esc(label)}</text>` : "";
  const S = yy => sub ? `<text x="${x}" y="${yy}" text-anchor="middle" class="tm">${esc(sub)}</text>` : "";
  if (k === "text") return `<g data-n class="${cls}">${L(y, "tm")}</g>`;
  if (k === "dot") return `<g data-n class="${cls}"><circle cx="${x}" cy="${y}" r="${w / 2}" style="fill:${fill};stroke:${cc};stroke-width:${sw}"/>
    <text x="${x}" y="${y + 5}" text-anchor="middle" class="t">${esc(label)}</text>${S(y + w / 2 + 16)}</g>`;
  if (k === "doc") return `<g data-n class="${cls}"><path d="M${x - w / 2} ${y - h / 2} h${w - 14} l14 14 v${h - 14} h${-w} z" style="fill:${fill};stroke:${cc};stroke-width:${sw}"/>
    <path d="M${x + w / 2 - 14} ${y - h / 2} v14 h14" fill="none" style="stroke:${cc};stroke-width:1.2"/>
    <text x="${x}" y="${y + 5}" text-anchor="middle" class="tm" style="fill:var(--ink)">${esc(label)}</text>${S(y + h / 2 + 16)}</g>`;
  if (k === "db") { const ry = 10;
    return `<g data-n class="${cls}"><path d="M${x - w / 2} ${y - h / 2 + ry} v${h - 2 * ry} a${w / 2} ${ry} 0 0 0 ${w} 0 v${-(h - 2 * ry)}" style="fill:${fill};stroke:${cc};stroke-width:${sw}"/>
    <ellipse cx="${x}" cy="${y - h / 2 + ry}" rx="${w / 2}" ry="${ry}" style="fill:var(--panel);stroke:${cc};stroke-width:${sw}"/>
    ${L(y + 8)}${S(y + 24)}</g>`; }
  return `<g data-n class="${cls}"><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="9" style="fill:${fill};stroke:${cc};stroke-width:${sw}"/>
    ${sub ? L(y - 3) + S(y + 15) : L(y + 5)}</g>`;
};

D.scene = (el, s, at = 0, prevVis) => {
  const ph = s.ph || [{}];
  const later = new Set(ph.flatMap(p => p.show || []));
  const vis = new Set(Object.keys(s.n).filter(id => !later.has(id)));
  let edges = [...(s.e || [])];
  ph.slice(0, at + 1).forEach(p => {
    (p.show || []).forEach(i => vis.add(i)); (p.hide || []).forEach(i => vis.delete(i));
    edges = edges.concat(p.e || []);
  });
  const cur = ph[at] || {}, on = new Set(cur.on || []);
  const N = s.n, h = s.h || 300;
  let g = `<defs><marker id="sa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker></defs>`;
  edges.forEach(([a, b, lab]) => {
    if (!vis.has(a) || !vis.has(b)) return;
    const A = N[a], B = N[b], p1 = edgePt(A, B[0], B[1]), p2 = edgePt(B, A[0], A[1]);
    g += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke="var(--muted)" stroke-width="1.6" marker-end="url(#sa)"/>`;
    if (lab) g += `<text x="${(p1[0] + p2[0]) / 2}" y="${(p1[1] + p2[1]) / 2 - 7}" text-anchor="middle" class="tm" style="paint-order:stroke;stroke:var(--panel);stroke-width:5px">${esc(lab)}</text>`;
  });
  Object.entries(N).forEach(([id, n]) => { if (vis.has(id)) g += drawNode(n, on.has(id), prevVis && !prevVis.has(id)); });
  (cur.flow || []).forEach(([a, b, c, k = 3]) => {
    if (!vis.has(a) || !vis.has(b)) return;
    const A = N[a], B = N[b], p1 = edgePt(A, B[0], B[1]), p2 = edgePt(B, A[0], A[1]);
    g = `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" style="stroke:${col(c || "hot")}" stroke-width="1.5" stroke-dasharray="3 5" opacity=".55"/>` + g;
    for (let i = 0; i < k; i++) {
      const bg = (i * 1.6 / k).toFixed(2);
      g += `<circle r="6" style="fill:${col(c || "hot")}" opacity="0"><set attributeName="opacity" to="1" begin="${bg}s"/>
        <animateMotion dur="1.6s" begin="${bg}s" repeatCount="indefinite" path="M${p1[0]} ${p1[1]} L${p2[0]} ${p2[1]}"/></circle>`;
    }
  });
  el.innerHTML = `<svg viewBox="0 0 640 ${h}" role="img">${g}</svg>` +
    (cur.note ? `<p class="cap note">${cur.note}</p>` : "") +
    (ph.length > 1 ? `<div class="ctrl phases">${ph.map((p, i) => `<button class="btn ${i === at ? "pri" : ""}" data-i="${i}">${i + 1}. ${esc(p.b)}</button>`).join("")}</div>` : "");
  el.querySelectorAll(".phases button").forEach(b => b.onclick = () => D.scene(el, s, +b.dataset.i, vis));
};

D.bars = (el, s, at = 0) => {
  const set = s.sets[at], unit = set.unit ?? s.unit ?? "";
  const max = Math.max(...(set.unit ? set.rows : s.sets.filter(x => !x.unit).flatMap(x => x.rows)).map(r => r[1]));
  el.innerHTML = `<div class="bars">${set.rows.map(([l, v, c]) => `<div class="brow"><span>${esc(l)}</span>
      <div class="bar"><i style="width:${Math.max(1, v / max * 100)}%;background:${col(c || "hot")}"></i></div><b>${esc(v.toLocaleString("en"))} ${esc(unit)}</b></div>`).join("")}</div>
    ${set.note ? `<p class="cap note">${set.note}</p>` : ""}
    ${s.sets.length > 1 ? `<div class="ctrl phases">${s.sets.map((x, i) => `<button class="btn ${i === at ? "pri" : ""}" data-i="${i}">${esc(x.b)}</button>`).join("")}</div>` : ""}`;
  el.querySelectorAll(".phases button").forEach(b => b.onclick = () => D.bars(el, s, +b.dataset.i));
};
}
