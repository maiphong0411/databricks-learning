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
    // Click every button inside the stage (first of each, re-querying because diagrams re-render)
    const n = await page.$$eval("#stage button", b => b.length);
    for (let i = 0; i < Math.min(n, 6); i++) {
      const b = (await page.$$("#stage button"))[i];
      if (b) await b.click().catch(() => {});
    }
    for (const r of await page.$$("#stage input[type=range]")) await r.fill("1").catch(() => {});
    console.log(`ok   ${s} (${n} buttons)`);
  }
  // Phone width: no sideways scroll
  await page.setViewportSize({ width: 390, height: 800 });
  for (const s of ["home", steps[0], steps[5]]) {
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
