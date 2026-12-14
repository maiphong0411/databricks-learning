// Module: Production
LESSON("bundles", [
  { t: "Everything as code", d: "scene",
    q: ["A teammate changed a job's schedule by clicking in the UI. Nobody knows when or why. What prevents this?", ["More meetings", "Defining jobs in files in Git and deploying them", "Fewer jobs"], 1, "If the definition lives in Git, every change has an author, a date and a review."],
    s: { h: 270, n: {
        y: [110, 70, "databricks.yml", "jobs, pipelines, targets", "violet", "doc", 60, 70],
        c: [110, 210, "src/", "notebooks, Python, SQL", "muted", "doc", 60, 70],
        cli: [330, 140, "databricks bundle deploy", "", "hot", "box", 220, 50],
        w: [550, 140, "Workspace", "jobs created", "green", "box", 150, 60] },
      e: [["y", "cli"], ["c", "cli"], ["cli", "w"]],
      ph: [
        { b: "In Git", on: ["y", "c"], note: "The bundle is a folder: your code plus one YAML file describing the jobs, pipelines and settings." },
        { b: "Deploy", on: ["cli", "w"], flow: [["y", "cli", "violet", 1], ["c", "cli", "muted", 1], ["cli", "w", "hot", 2]], note: "One command creates or updates everything in the workspace to match the files." } ] },
    p: ["Clicking jobs together in a UI doesn't scale: no history, no review, no copy for testing.",
        "<b>Declarative Automation Bundles</b> (renamed from Databricks Asset Bundles in 2026) describe jobs, pipelines and other resources in <code>databricks.yml</code>, next to your code. <code>databricks bundle deploy</code> makes the workspace match."],
    fp: "Whatever isn't in version control can't be reviewed, repeated or rolled back.",
    k: "Bundle = code + YAML. Deploy with one command." },
  { t: "One bundle, three environments", d: "scene",
    s: { h: 260, n: {
        b: [100, 130, "bundle", "", "violet", "dot", 70],
        d: [360, 50, "dev", "your own copy, small data", "blue", "box", 200],
        s: [360, 130, "staging", "real-like data, tests", "yellow", "box", 200],
        p: [360, 210, "prod", "service principal, schedules on", "hot", "box", 200] },
      ph: [
        { b: "-t dev", e: [["b", "d"]], on: ["d"], flow: [["b", "d", "blue", 2]], note: "databricks bundle deploy -t dev: deploys under your name, so you can't break anyone else's work." },
        { b: "-t staging", e: [["b", "s"]], on: ["s"], flow: [["b", "s", "yellow", 2]], note: "Same files, staging settings: integration tests run here." },
        { b: "-t prod", e: [["b", "p"]], on: ["p"], flow: [["b", "p", "hot", 2]], note: "Same files again, prod settings: runs as a service principal (a robot account), not a person." } ] },
    p: ["The YAML defines <b>targets</b>: dev, staging, prod. Each overrides what differs (catalog names, cluster sizes, who it runs as) while the code stays identical.",
        "What you tested is exactly what ships."],
    fp: "Change one variable at a time. Same code, different settings, so a difference in behaviour must come from the settings.",
    k: "Targets differ in settings, never in code." },
  { t: "The CI/CD pipeline", d: "scene",
    s: { h: 250, n: {
        pr: [110, 70, "Pull request", "", "muted"],
        t: [320, 70, "Tests", "unit + validate", "blue"],
        st: [530, 70, "Deploy staging", "", "yellow"],
        ok: [530, 190, "Approve", "", "violet"],
        pd: [320, 190, "Deploy prod", "", "hot"] },
      e: [["pr", "t"], ["t", "st"], ["st", "ok"], ["ok", "pd"]],
      ph: [
        { b: "Check", on: ["pr", "t"], flow: [["pr", "t", "blue", 2]], note: "Every pull request runs tests and databricks bundle validate." },
        { b: "Stage", on: ["st"], flow: [["t", "st", "yellow", 2]], note: "On merge, CI deploys to staging and runs the job end to end." },
        { b: "Ship", on: ["ok", "pd"], flow: [["st", "ok", "violet", 1], ["ok", "pd", "hot", 2]], note: "After approval, the same bundle deploys to prod. No manual clicks anywhere." } ] },
    p: ["Put it together with any CI system (GitHub Actions, Azure DevOps, GitLab): test on every change, deploy to staging on merge, promote to prod after approval.",
        "This course's own website uses the same idea: a daily self-test and a deploy that only runs after tests pass."],
    fp: "Automate the path to production, so the safe way is also the easy way.",
    k: "PR → test → staging → approve → prod." },
], [
  { q: "What is in a bundle?", a: ["Only notebooks", "Code plus a YAML file describing resources and targets", "A zip of the workspace"], c: 1, w: "databricks.yml + source files, in Git." },
  { q: "How do dev and prod differ in a well-built bundle?", a: ["Different code", "Same code, different target settings", "Prod has no tests"], c: 1, w: "Targets override settings, not logic." },
  { q: "Who should prod jobs run as?", a: ["The last person who deployed", "A service principal", "An admin's personal account"], c: 1, w: "Robot accounts don't leave the company or change roles." },
]);

LESSON("tuning", [
  { t: "Skew: one slow task holds everyone", d: "bars",
    q: ["199 tasks finish in 10 s, one task takes 10 minutes. How long does the stage take?", ["About 10 s", "About 10 minutes", "The average"], 1, "A stage ends when its slowest task ends."],
    s: { unit: "s", sets: [
      { b: "Before", rows: [["Task 1", 10, "blue"], ["Task 2", 11, "blue"], ["Task 3", 9, "blue"], ["Task 4 (country = VN)", 600, "hot"]], note: "One key (VN) has most of the rows, so its partition is huge. Everyone waits for task 4." },
      { b: "After AQE skew split", rows: [["Task 1", 10, "blue"], ["Task 2", 11, "blue"], ["Task 3", 9, "blue"], ["Task 4a–4f (VN split)", 100, "green"]], note: "The big partition was split into pieces that run in parallel." } ] },
    p: ["<b>Skew</b> means uneven data: one key has far more rows than others, so one task gets a giant partition.",
        "The Spark UI shows it clearly: the max task time is many times the median. The whole stage waits for that one task."],
    fp: "Parallel work finishes when the slowest piece finishes. Balance beats total speed.",
    k: "Look at max vs median task time in the Spark UI." },
  { t: "Spill: when memory runs out", d: "scene",
    s: { h: 250, n: {
        m: [170, 120, "Memory", "fast", "green", "box", 160, 90],
        d: [450, 120, "Local disk", "much slower", "hot", "box", 160, 90] },
      ph: [
        { b: "Fits", on: ["m"], note: "The partition fits in an executor's memory. Sorting and joining are fast." },
        { b: "Too big", on: ["d"], e: [["m", "d", "spill"]], flow: [["m", "d", "hot", 4]], note: "The partition doesn't fit, so Spark writes parts to disk and reads them back: spill. Shows up as \"spill (disk)\" in the Spark UI." },
        { b: "Fix", on: ["m"], hide: ["d"], note: "Smaller partitions (more of them), less data per task (filter early), or bigger-memory workers." } ] },
    p: ["Each task holds its partition in memory while sorting, joining or aggregating. If it doesn't fit, Spark <b>spills</b> to disk, which is much slower.",
        "Fixes: more, smaller partitions; filtering or selecting fewer columns early; or machines with more memory per core."],
    fp: "Memory is fast and small, disk is big and slow. Size the work to fit the fast tier.",
    k: "Spill = partitions too big for memory." },
  { t: "AQE: re-plan while running", d: "scene",
    s: { h: 270, n: {
        p: [100, 135, "Plan", "estimated sizes", "muted"],
        s1: [260, 135, "Stage 1 runs", "measures real sizes", "blue"],
        a: [495, 50, "Merge tiny partitions", "", "green", "box", 200], b: [495, 135, "Switch to broadcast join", "", "green", "box", 200], c: [495, 220, "Split skewed partition", "", "green", "box", 200] },
      e: [["p", "s1"]],
      ph: [
        { b: "Measure", on: ["s1"], flow: [["p", "s1", "blue", 2]], note: "Plans start from estimates, which are often wrong. After each stage, Spark knows the real sizes." },
        { b: "Re-plan", e: [["s1", "a"], ["s1", "b"], ["s1", "c"]], on: ["a", "b", "c"], flow: [["s1", "a", "green", 1], ["s1", "b", "green", 1], ["s1", "c", "green", 1]], note: "AQE uses those sizes to adjust the rest of the plan: fewer tiny tasks, cheaper joins, balanced skew." } ] },
    p: ["<b>Adaptive Query Execution (AQE)</b>, on by default, re-plans a query between stages using real sizes it just measured.",
        "It merges many tiny partitions, switches to a broadcast join when one side turns out small (no shuffle needed), and splits skewed partitions."],
    fp: "Decide with measurements, not guesses, as soon as measurements exist.",
    k: "Most tuning today: keep AQE on, fix data layout, then check the Spark UI." },
], [
  { q: "Why does one skewed task slow the whole stage?", a: ["It uses all the memory", "A stage finishes only when its slowest task finishes", "Skew deletes data"], c: 1, w: "Parallel work waits for the slowest piece." },
  { q: "What is spill?", a: ["Data written to disk because it doesn't fit in memory", "A lost file", "A failed job"], c: 0, w: "It's slow because disk is much slower than memory." },
  { q: "What does AQE use to re-plan a query?", a: ["Guesses from yesterday", "Real sizes measured after each stage", "Random choices"], c: 1, w: "Runtime statistics replace estimates." },
]);

LESSON("capstone", [
  { t: "The whole lakehouse in one picture", d: "scene",
    s: { h: 300, n: {
        f: [60, 70, "files", "", "muted", "doc", 50, 56],
        al: [180, 70, "Auto Loader", "", "blue", "box", 116],
        br: [180, 175, "bronze", "", "yellow", "db", 100, 60],
        si: [330, 175, "silver", "expectations", "muted", "db", 110, 60],
        go: [480, 175, "gold", "materialized view", "hot", "db", 120, 60],
        db: [580, 70, "dashboard", "", "yellow", "box", 100],
        ml: [580, 270, "model", "MLflow", "violet", "box", 90],
        uc: [330, 70, "Unity Catalog", "grants · lineage", "violet", "box", 150],
        jb: [330, 270, "Lakeflow Job", "+ bundle deploy", "green", "box", 150] },
      ph: [
        { b: "Ingest", on: ["al", "br"], e: [["f", "al"], ["al", "br"]], flow: [["f", "al", "blue", 2], ["al", "br", "yellow", 2]], note: "Auto Loader loads new files into bronze (Data engineering module)." },
        { b: "Refine", on: ["si", "go"], e: [["br", "si"], ["si", "go"]], flow: [["br", "si", "muted", 2], ["si", "go", "hot", 2]], note: "A declarative pipeline cleans into silver with expectations and builds gold (Medallion, Pipelines)." },
        { b: "Use", on: ["db", "ml"], e: [["go", "db"], ["go", "ml"]], flow: [["go", "db", "yellow", 2], ["go", "ml", "violet", 2]], note: "A SQL warehouse serves the dashboard; gold feeds a model in MLflow (Analytics and AI)." },
        { b: "Govern and run", on: ["uc", "jb"], note: "Unity Catalog governs every table; a Lakeflow Job runs it all, deployed from Git with a bundle (Governance, Production)." } ] },
    p: ["Every lesson was one piece. Here they are together: a working lakehouse, from raw files to a dashboard and a model.",
        "Click through the phases and name the lesson behind each box. If one is fuzzy, that's your next review card."],
    fp: "A system is just the earlier problems, solved and connected.",
    k: "Files → bronze → silver → gold → BI and ML, governed and automated." },
  { t: "Build it yourself, free", d: "scene",
    q: ["Which Databricks offering lets you practise without paying?", ["Free Edition", "A 10-year contract", "Only the docs"], 0, "Free Edition is a free, serverless-only workspace for learning, with usage limits."],
    s: { h: 280, n: {
        s1: [110, 50, "1. Sign up", "Databricks Free Edition", "blue", "box", 200],
        s2: [110, 140, "2. Upload a CSV", "to a volume", "blue", "box", 200],
        s3: [110, 230, "3. Notebook", "bronze → silver → gold", "blue", "box", 200],
        s4: [460, 50, "4. Dashboard", "on your gold table", "green", "box", 200],
        s5: [460, 140, "5. Schedule", "a Lakeflow Job", "green", "box", 200],
        s6: [460, 230, "6. Share", "a screenshot + your code", "hot", "box", 200] },
      e: [["s1", "s2"], ["s2", "s3"], ["s3", "s4"], ["s4", "s5"], ["s5", "s6"]],
      ph: [
        { b: "Set up", on: ["s1", "s2"], note: "Free Edition gives you a serverless workspace with quotas, made for learning (not for commercial use)." },
        { b: "Build", on: ["s3", "s4"], note: "Use any public CSV (e.g. sales or weather data). Write the three layers in a notebook, then chart gold." },
        { b: "Ship", on: ["s5", "s6"], note: "Schedule it and share the result. A working project is the best proof of what you learned." } ] },
    p: ["Reading isn't the same as doing. <b>Databricks Free Edition</b> gives you a free, serverless workspace to practise everything here, within usage limits.",
        "Follow the six steps. It takes an afternoon, and you'll touch volumes, Delta tables, the medallion layers, a dashboard and a job."],
    fp: "You understand a system when you can rebuild it from scratch.",
    k: "Finish the course by building the picture from step 1." },
], [
  { q: "In the capstone, what moves new files into bronze?", a: ["Auto Loader", "Genie", "MLflow"], c: 0, w: "Incremental file ingestion." },
  { q: "What governs access to every table in the picture?", a: ["Unity Catalog", "The dashboard", "The job"], c: 0, w: "One catalog for permissions and lineage." },
  { q: "How should the whole pipeline be deployed to production?", a: ["Clicking in the UI", "A bundle deployed by CI from Git", "Emailing notebooks"], c: 1, w: "Everything as code, promoted through targets." },
]);
