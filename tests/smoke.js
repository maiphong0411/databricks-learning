// Self-test: open every step, click every control, fail on console errors or empty diagrams.
// Usage: node tests/smoke.js [baseUrl]   (default http://localhost:8000)
const { chromium } = require("playwright");
const base = process.argv[2] || "http://localhost:8000";

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => m.type() === "error" && errors.push("console: " + m.text()));

  await page.goto(base + "/#home");
  await page.waitForSelector(".mods");
  const steps = await page.evaluate(() =>
    COURSE.flatMap(m => m.lessons).filter(l => l.steps).flatMap(l => l.steps.map((_, i) => `${l.id}-${i + 1}`)));

  let fails = 0;
  for (const s of steps) {
    await page.goto(`${base}/#${s}`);
    await page.waitForTimeout(150);
    const size = await page.$eval("#stage", el => el.innerHTML.length);
    if (size < 200) { fails++; console.log(`FAIL ${s}: stage empty`); continue; }
    // Click every button inside the stage (re-querying because diagrams re-render),
    // and after each click check the diagram's layout: nothing off-canvas, no overlapping boxes.
    const n = await page.$$eval("#stage button", b => b.length);
    for (let i = -1; i < Math.min(n, 9); i++) {
      if (i >= 0) { const b = (await page.$$("#stage button"))[i]; if (b) await b.click().catch(() => {}); await page.waitForTimeout(80); }
      const bad = await page.evaluate(() => {
        const svg = document.querySelector("#stage svg"); if (!svg || !svg.viewBox.baseVal) return [];
        const W = svg.viewBox.baseVal.width, H = svg.viewBox.baseVal.height, out = [];
        for (const el of svg.querySelectorAll("text,rect,ellipse,path,line")) {
          const b = el.getBBox(); if (!b.width) continue;
          if (b.x < -6 || b.x + b.width > W + 6 || b.y + b.height > H + 6 || b.y < -6) out.push(`off-canvas: ${(el.textContent || el.tagName).slice(0, 30)}`);
        }
        const boxes = [...svg.querySelectorAll("g[data-n]")].map(g => [g, g.getBBox()]);
        for (let a = 0; a < boxes.length; a++) for (let c = a + 1; c < boxes.length; c++) {
          const A = boxes[a][1], B = boxes[c][1];
          const ox = Math.min(A.x + A.width, B.x + B.width) - Math.max(A.x, B.x), oy = Math.min(A.y + A.height, B.y + B.height) - Math.max(A.y, B.y);
          if (ox > 2 && oy > 2) out.push(`overlap: "${boxes[a][0].textContent.trim().slice(0, 24)}" & "${boxes[c][0].textContent.trim().slice(0, 24)}"`);
        }
        return out;
      });
      for (const m of new Set(bad)) { fails++; console.log(`FAIL ${s}${i >= 0 ? " phase " + (i + 1) : ""}: ${m}`); }
    }
    for (const r of await page.$$("#stage input[type=range]")) await r.fill("1").catch(() => {});
    console.log(`ok   ${s} (${n} buttons)`);
  }
  // Phone width: no sideways scroll
  // Labs page: one card per module, every download link serves a real notebook
  await page.goto(`${base}/#labs`);
  const files = await page.$$eval("[data-lab]", as => as.map(a => a.getAttribute("href")));
  const mods = await page.evaluate(() => COURSE.length);
  if (files.length !== mods) { fails++; console.log(`FAIL labs: ${files.length} labs for ${mods} modules`); }
  for (const f of files) {
    const res = await page.request.get(`${base}/${f}`);
    const body = res.ok() ? await res.text() : "";
    if (!body.startsWith("# Databricks notebook source")) { fails++; console.log(`FAIL labs: ${f} not served as a notebook (${res.status()})`); }
  }
  console.log(`ok   labs (${files.length} notebooks)`);

  await page.setViewportSize({ width: 390, height: 800 });
  for (const s of ["home", "labs", steps[0], steps[5]]) {
    await page.goto(`${base}/#${s}`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 1) { fails++; console.log(`FAIL ${s}: page ${over}px wider than phone`); }
  }
  await browser.close();
  errors.forEach(e => console.log("FAIL " + e));
  fails += errors.length;
  console.log(fails ? `\n${fails} problem(s)` : `\nAll ${steps.length} steps passed`);
  process.exit(fails ? 1 : 0);
})();
