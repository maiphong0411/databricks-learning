// Module: Data engineering
LESSON("medallion", [
  { t: "Raw, clean, ready", d: "scene",
    s: { h: 290, n: {
        a: [60, 60, "app DB", "", "muted", "dot", 60], b: [60, 150, "files", "", "muted", "dot", 60], c: [60, 240, "events", "", "muted", "dot", 60],
        br: [230, 150, "Bronze", "raw, as received", "yellow", "db", 120, 90],
        si: [400, 150, "Silver", "cleaned, joined", "muted", "db", 120, 90],
        go: [560, 150, "Gold", "business-ready", "hot", "db", 110, 90] },
      e: [["a", "br"], ["b", "br"], ["c", "br"], ["br", "si"], ["si", "go"]],
      ph: [
        { b: "Land", on: ["br"], flow: [["a", "br", "yellow", 2], ["b", "br", "yellow", 2], ["c", "br", "yellow", 2]], note: "Bronze keeps data exactly as it came: duplicates, typos and all, plus when and where it arrived." },
        { b: "Clean", on: ["si"], flow: [["br", "si", "muted", 3]], note: "Silver fixes types, removes duplicates, applies rules and joins sources. One trustworthy row per thing." },
        { b: "Serve", on: ["go"], flow: [["si", "go", "hot", 2]], note: "Gold shapes data for a use: daily revenue per store, features for a model." } ] },
    p: ["Data arrives messy from many systems. Cleaning it in one giant step makes bugs hard to find and fix.",
        "The <b>medallion</b> pattern cleans in three layers: <b>bronze</b> (raw), <b>silver</b> (clean), <b>gold</b> (ready for a purpose). Each layer is a set of Delta tables."],
    fp: "Separate steps you'll want to inspect or redo independently.",
    k: "Bronze = what happened. Silver = what's true. Gold = what's useful." },
  { t: "Why keep the raw copy?", d: "scene",
    q: ["Silver had a bug for a week: prices were rounded. Bronze was kept untouched. What now?", ["The data is lost", "Fix the code and rebuild silver from bronze", "Ask every source to resend"], 1, "Bronze still holds the original values, so silver and gold can be recomputed."],
    s: { h: 250, n: {
        br: [110, 130, "Bronze", "untouched", "yellow", "db", 130, 90],
        bad: [330, 70, "Silver v1", "bug: rounded prices", "hot"],
        fix: [330, 190, "Silver v2", "fixed code", "green"],
        go: [540, 130, "Gold", "recomputed", "green", "db", 120, 80] },
      ph: [
        { b: "Bug found", hide: ["fix"], on: ["bad"], e: [["br", "bad"], ["bad", "go"]], flow: [["br", "bad", "hot", 2]], note: "A rule in silver was wrong. Every downstream number is off." },
        { b: "Replay from bronze", show: ["fix"], hide: ["bad"], on: ["fix", "go"], e: [["br", "fix"], ["fix", "go"]], flow: [["br", "fix", "green", 3], ["fix", "go", "green", 2]], note: "Because bronze is the raw truth, fixing the code and re-running is enough." } ] },
    p: ["Bronze looks wasteful: why store data you'll clean anyway? Because cleaning code has bugs, and business rules change.",
        "With the raw data kept, any later layer can be rebuilt. Without it, a bug can destroy information forever."],
    fp: "Transformations can be redone; lost raw data can't. Keep the source of truth.",
    k: "Never clean data in place. Build cleaner copies downstream." },
], [
  { q: "Which layer stores data exactly as it arrived?", a: ["Bronze", "Silver", "Gold"], c: 0, w: "Bronze is the raw landing layer." },
  { q: "Where would \"daily revenue per store\" live?", a: ["Bronze", "Silver", "Gold"], c: 2, w: "Gold holds aggregates shaped for a business use." },
  { q: "Main reason to keep bronze?", a: ["It's faster to query", "To rebuild silver and gold when logic changes or had bugs", "Regulations ban deletes"], c: 1, w: "Raw data lets you recompute everything downstream." },
]);

LESSON("autoloader", [
  { t: "Which files are new?", d: "scene",
    q: ["A folder has 1 million files. 50 arrived since yesterday. What should a daily load read?", ["All 1 million", "Just the 50 new ones", "The newest 1,000"], 1, "Re-reading old files wastes time and creates duplicates. Only new files should be read."],
    s: { h: 270, n: {
        f1: [70, 70, "a.json", "", "muted", "doc"], f2: [70, 160, "b.json", "", "muted", "doc"], f3: [170, 70, "c.json", "new", "hot", "doc"], f4: [170, 160, "d.json", "new", "hot", "doc"],
        al: [360, 115, "Auto Loader", "cloudFiles", "blue"],
        ck: [360, 235, "Checkpoint", "files already loaded", "violet"],
        t: [560, 115, "bronze table", "", "yellow", "db", 120, 80] },
      e: [["al", "t"], ["al", "ck"]],
      ph: [
        { b: "First run", hide: ["f3", "f4"], flow: [["f1", "al", "blue", 1], ["f2", "al", "blue", 1], ["al", "t", "yellow", 2]], on: ["ck"], note: "Loads a.json and b.json, and records both in the checkpoint." },
        { b: "New files land", show: ["f3", "f4"], flow: [["f3", "al", "hot", 2], ["f4", "al", "hot", 2], ["al", "t", "yellow", 2]], on: ["al"], note: "Only c.json and d.json are read. The checkpoint says a and b are done." } ] },
    p: ["Files keep landing in cloud storage. Each run must load <b>only new files, exactly once</b>.",
        "<b>Auto Loader</b> (<code>spark.readStream.format(\"cloudFiles\")</code>) remembers every file it has processed in a <b>checkpoint</b>. Restart it any time and it continues where it stopped."],
    fp: "To process each thing once, remember what you've already done, and save that memory with the output.",
    k: "Auto Loader = incremental file ingestion with a memory." },
  { t: "Two ways to notice files", d: "scene",
    s: { h: 260, n: {
        s: [110, 130, "Storage folder", "", "green", "db", 150, 90],
        l: [380, 60, "Directory listing", "\"what's here now?\"", "muted"],
        n: [380, 200, "File events", "\"tell me when a file lands\"", "blue"],
        al: [570, 130, "Auto Loader", "", "blue", "box", 110] },
      e: [["l", "al"], ["n", "al"]],
      ph: [
        { b: "Listing", on: ["l"], flow: [["s", "l", "muted", 4]], note: "The default: list the folder each time. Simple, but slow and costly with millions of files." },
        { b: "File events", on: ["n"], flow: [["s", "n", "blue", 1]], note: "Storage sends an event per new file. Auto Loader reads the events instead of the whole folder. Recommended for most workloads." } ] },
    p: ["How does Auto Loader find new files? <b>Directory listing</b> (the default) asks the storage for the full file list every run. <b>File notification</b> mode (file events) has the storage announce each new file.",
        "Databricks now recommends file events for most workloads: cost stays flat however big the folder grows."],
    fp: "Asking \"what changed?\" every time scales with the total. Being told about each change scales with the changes.",
    k: "Big or busy folders: use file events." },
  { t: "When the data changes shape", d: "scene",
    s: { h: 260, n: {
        o: [100, 80, "{id, price}", "old files", "muted", "doc"],
        nw: [100, 190, "{id, price, coupon}", "new file", "hot", "doc", 70],
        al: [330, 130, "Auto Loader", "schema location", "blue"],
        t: [540, 80, "table + coupon column", "", "green"],
        r: [540, 200, "_rescued_data", "values that didn't fit", "violet"] },
      e: [["o", "al"]],
      ph: [
        { b: "New column", on: ["nw"], flow: [["nw", "al", "hot", 2]], note: "Default mode addNewColumns: the stream stops once with a schema-change error." },
        { b: "Restart", show: ["t"], on: ["t"], e: [["al", "t"]], flow: [["al", "t", "green", 2]], note: "On restart the new column is added and loading continues. Scheduled jobs simply retry." },
        { b: "Bad value", show: ["r"], on: ["r"], e: [["al", "r"]], flow: [["al", "r", "violet", 1]], note: "A value of the wrong type isn't dropped: it goes to the _rescued_data column so you can fix it later." } ] },
    p: ["Sources add fields over time. Auto Loader infers the schema, saves it (<code>cloudFiles.schemaLocation</code>) and tracks changes.",
        "By default a new column makes the stream stop once, then restart with the column added. Values that don't fit go to <code>_rescued_data</code> instead of disappearing."],
    fp: "Never silently drop data you don't understand. Park it where a person can look.",
    k: "Schema evolution: stop, add the column, continue. Nothing lost." },
], [
  { q: "How does Auto Loader avoid loading the same file twice?", a: ["It deletes files after loading", "It records loaded files in its checkpoint", "It compares file contents"], c: 1, w: "The checkpoint is its memory of what's done." },
  { q: "Which file detection mode does Databricks recommend for most workloads?", a: ["Directory listing", "File notification (file events)", "Manual lists"], c: 1, w: "Events scale with new files, not with folder size." },
  { q: "A value has the wrong type for its column. Where does Auto Loader put it?", a: ["Drops it", "_rescued_data column", "Crashes forever"], c: 1, w: "It's rescued so nothing is silently lost." },
]);

LESSON("streaming", [
  { t: "A stream is a table that keeps growing", d: "scene",
    s: { h: 290, n: {
        src: [90, 130, "Events", "clicks, orders", "hot", "dot", 70],
        r1: [300, 45, "row 1", "", "muted", "box", 124, 38], r2: [300, 95, "row 2", "", "muted", "box", 124, 38], r3: [300, 145, "row 3", "", "muted", "box", 124, 38], r4: [300, 195, "row 4 (new)", "", "hot", "box", 124, 38], r5: [300, 245, "row 5 (new)", "", "hot", "box", 124, 38],
        q: [530, 150, "Query", "runs on new rows only", "blue"] },
      ph: [
        { b: "So far", hide: ["r4", "r5"], flow: [["src", "r3", "hot", 2]], note: "Think of the stream as a table with no end. Rows 1–3 are already processed." },
        { b: "More arrive", show: ["r4", "r5"], on: ["r4", "r5", "q"], e: [["r4", "q"], ["r5", "q"]], flow: [["r4", "q", "blue", 1], ["r5", "q", "blue", 1]], note: "The same query runs again on just the new rows and updates the result." } ] },
    p: ["Structured Streaming's key idea: a stream is just a <b>table that keeps getting new rows</b>. You write a normal query (<code>spark.readStream</code> instead of <code>spark.read</code>).",
        "Spark runs it incrementally: each time, only the new rows are processed and the result is updated."],
    fp: "If a query's result can be updated from just the new input, you never need to reprocess the old input.",
    k: "Same DataFrame code for batch and streaming." },
  { t: "How often should it run?", d: "bars",
    q: ["Data is needed by 8 a.m. daily. Which trigger is cheapest?", ["Run continuously", "availableNow, once a day", "Every second"], 1, "availableNow processes everything new, then stops: streaming correctness at batch cost."],
    s: { unit: "h/day", sets: [
      { b: "Compute hours per day", rows: [["Continuous", 24, "hot"], ["Every 15 min", 6, "yellow"], ["availableNow daily", 0.5, "green"]], note: "Illustrative. Same code, same checkpoint; only the trigger changes how long compute stays on." },
      { b: "Data freshness", unit: "min late", rows: [["Continuous", 0.1, "green"], ["Every 15 min", 15, "yellow"], ["availableNow daily", 1440, "hot"]], note: "Lower is fresher. You trade compute hours for freshness." } ] },
    p: ["A <b>trigger</b> says when to process new data: continuously in small batches, on a fixed interval, or <code>availableNow</code>: process everything new, then stop.",
        "Many \"batch\" jobs are best written as streams with <code>availableNow</code>: incremental and exactly-once, but compute runs only a few minutes."],
    fp: "Freshness costs compute time. Pay only for the freshness the business needs.",
    k: "Need it fresh? Short interval. Need it cheap? availableNow." },
  { t: "Crash, restart, no duplicates", d: "scene",
    s: { h: 280, n: {
        src: [90, 130, "Source", "offset 1,000", "hot"],
        j: [300, 130, "Stream", "", "blue"],
        ck: [300, 240, "Checkpoint", "done up to 1,000", "violet"],
        t: [520, 130, "Delta table", "", "green", "db", 120, 80],
        x: [300, 40, "crash!", "", "hot", "text"] },
      e: [["src", "j"], ["j", "t"], ["j", "ck"]],
      ph: [
        { b: "Process", flow: [["src", "j", "hot", 2], ["j", "t", "green", 2]], on: ["ck"], note: "Each micro-batch writes to Delta and records how far it got." },
        { b: "Crash", show: ["x"], on: ["j"], note: "The machine dies mid-batch. That batch's Delta commit never happened, so nothing half-written is visible." },
        { b: "Restart", hide: ["x"], flow: [["ck", "j", "violet", 1], ["src", "j", "hot", 2], ["j", "t", "green", 2]], note: "It reads the checkpoint and redoes the unfinished batch. Delta ignores a batch it already committed: exactly once." } ] },
    p: ["Machines fail. The stream's <b>checkpoint</b> stores which input offsets were processed. The Delta sink's commits are atomic and remember which batch they came from.",
        "Together: after a crash, the stream redoes the unfinished batch, and nothing is lost or written twice."],
    fp: "Exactly-once = replayable input + saved progress + all-or-nothing output.",
    k: "Never delete or share a stream's checkpoint folder." },
], [
  { q: "In Structured Streaming, a stream is treated as…", a: ["A file", "A table that keeps growing", "A queue of emails"], c: 1, w: "New data = new rows appended to an unbounded table." },
  { q: "What does trigger(availableNow=True) do?", a: ["Runs forever", "Processes all new data, then stops", "Processes one row"], c: 1, w: "Incremental like streaming, cost like batch." },
  { q: "What makes a stream restart without duplicates?", a: ["The checkpoint plus atomic Delta writes", "Luck", "A bigger cluster"], c: 0, w: "Saved progress plus all-or-nothing output." },
]);

LESSON("pipelines", [
  { t: "Say what, not how", d: "scene",
    s: { h: 280, n: {
        c1: [165, 60, "CREATE STREAMING TABLE bronze", "", "yellow", "box", 260, 40],
        c2: [165, 140, "CREATE STREAMING TABLE silver", "", "muted", "box", 260, 40],
        c3: [165, 220, "CREATE MATERIALIZED VIEW gold", "", "hot", "box", 260, 40],
        e: [470, 140, "Pipeline engine", "orders, retries, scaling", "blue", "box", 200, 60],
        g: [470, 250, "DAG: bronze → silver → gold", "", "green", "text"] },
      ph: [
        { b: "You declare", on: ["c1", "c2", "c3"], note: "Each statement says what a table should contain. No scheduling code, no order." },
        { b: "Engine plans", show: ["g"], on: ["e"], flow: [["c1", "e", "yellow", 1], ["c2", "e", "muted", 1], ["c3", "e", "hot", 1]], note: "The engine reads the queries, sees that silver reads bronze and gold reads silver, and runs them in order, incrementally." } ] },
    p: ["<b>Lakeflow Spark Declarative Pipelines</b> (formerly Delta Live Tables) let you declare tables instead of writing the steps.",
        "<code>CREATE OR REFRESH STREAMING TABLE bronze AS SELECT * FROM STREAM read_files('/Volumes/raw/orders')</code>. A <b>streaming table</b> processes each new row once. A <b>materialized view</b> keeps a query's result up to date. The engine works out the order, the checkpoints and the retries."],
    fp: "When you describe the result instead of the steps, the system is free to choose the best steps.",
    k: "Streaming tables for appends; materialized views for results that need recomputing." },
  { t: "Quality rules inside the pipeline", d: "scene",
    q: ["Rule: amount > 0, ON VIOLATION DROP ROW. 1,000 rows arrive, 12 have amount = -5. What happens?", ["The pipeline stops", "988 rows load, 12 are dropped and counted", "All 1,000 load"], 1, "DROP ROW filters bad rows and records how many, so you can monitor it."],
    s: { h: 260, n: {
        in: [90, 130, "1,000 rows", "", "muted", "dot", 80],
        x: [310, 130, "EXPECT amount > 0", "", "violet", "box", 190, 50],
        ok: [530, 70, "988 pass", "", "green"], dr: [530, 200, "12 dropped", "logged in metrics", "hot"] },
      e: [["in", "x"], ["x", "ok"], ["x", "dr"]],
      ph: [
        { b: "warn (default)", flow: [["x", "ok", "green", 3]], note: "Keep every row, but count violations in the pipeline's metrics." },
        { b: "DROP ROW", on: ["dr"], flow: [["x", "ok", "green", 3], ["x", "dr", "hot", 1]], note: "Bad rows are filtered out and counted." },
        { b: "FAIL UPDATE", on: ["x"], note: "Any violation stops the update. Use when bad data must never land." } ] },
    p: ["An <b>expectation</b> is a data quality rule on a table: <code>CONSTRAINT valid_amount EXPECT (amount > 0) ON VIOLATION DROP ROW</code>.",
        "Choose what happens on failure: warn and keep (default), drop the row, or fail the update. Counts appear in the pipeline's event log, so data quality becomes a graph you can watch."],
    fp: "Check quality where data enters a table, not after someone finds a wrong number in a report.",
    k: "Expectations: warn, drop or fail, and always counted." },
  { t: "AUTO CDC: changes in any order", d: "scene",
    s: { h: 260, n: {
        e1: [80, 60, "id 7: price 10", "seq 1", "muted"], e3: [80, 140, "id 7: price 12", "seq 3", "muted"], e2: [80, 220, "id 7: price 11", "seq 2 (late)", "hot"],
        ac: [320, 140, "AUTO CDC", "KEYS id, SEQUENCE BY seq", "violet", "box", 210, 60],
        t: [540, 140, "id 7: price 12", "latest wins", "green"] },
      e: [["ac", "t"]],
      ph: [
        { b: "Events arrive", flow: [["e1", "ac", "muted", 1], ["e3", "ac", "muted", 1], ["e2", "ac", "hot", 1]], note: "Change events from a database arrive out of order: seq 2 comes after seq 3." },
        { b: "Apply by sequence", on: ["t", "ac"], flow: [["ac", "t", "green", 2]], note: "AUTO CDC orders by the sequence column, so the late seq 2 doesn't overwrite the newer price." } ] },
    p: ["Change feeds from other databases send inserts, updates and deletes, sometimes late or out of order. Getting this right by hand with MERGE is hard.",
        "<b>AUTO CDC</b> (formerly APPLY CHANGES) takes the key and a sequence column and does it correctly. It can keep only the latest row (SCD type 1) or full history (SCD type 2)."],
    fp: "Order by when a change happened, not when it arrived.",
    k: "AUTO CDC = MERGE with ordering and history handled for you." },
], [
  { q: "Lakeflow Spark Declarative Pipelines was formerly called…", a: ["Delta Live Tables", "Auto Loader", "Unity Catalog"], c: 0, w: "Renamed; the ideas and many APIs carry over." },
  { q: "Who decides the order bronze → silver → gold runs in?", a: ["You, in a scheduler", "The pipeline engine, from the queries' dependencies", "Alphabetical order"], c: 1, w: "It reads which tables each query reads from." },
  { q: "A late change event (older sequence) arrives after a newer one. AUTO CDC…", a: ["overwrites with the late one", "keeps the newer value", "fails"], c: 1, w: "It orders changes by the sequence column." },
]);

LESSON("jobs", [
  { t: "A job is a graph of tasks", d: "scene",
    s: { h: 280, n: {
        i: [75, 140, "Ingest", "", "yellow"],
        a: [225, 70, "Clean orders", "", "muted"], b: [225, 210, "Clean users", "", "muted"],
        g: [385, 140, "Build gold", "", "hot"],
        d: [545, 140, "Refresh BI", "", "green"] },
      e: [["i", "a"], ["i", "b"], ["a", "g"], ["b", "g"], ["g", "d"]],
      ph: [
        { b: "Step 1", on: ["i"], note: "Each box is a task: a notebook, SQL query, pipeline, Python file or another job." },
        { b: "Step 2", on: ["a", "b"], flow: [["i", "a", "muted", 2], ["i", "b", "muted", 2]], note: "Tasks with no dependency on each other run in parallel." },
        { b: "Step 3", on: ["g", "d"], flow: [["a", "g", "hot", 1], ["b", "g", "hot", 1], ["g", "d", "green", 2]], note: "Build gold waits for both cleaning tasks, then the dashboard refreshes." } ] },
    p: ["Real pipelines have many steps with dependencies. <b>Lakeflow Jobs</b> (formerly Workflows) runs them as a <b>DAG</b>: boxes are tasks, arrows mean \"wait for\".",
        "Independent tasks run in parallel, and each task starts only when what it depends on has succeeded."],
    fp: "Write down only the dependencies; the order and the parallelism follow from them.",
    k: "Job = tasks + dependencies + a trigger." },
  { t: "When a task fails", d: "scene",
    q: ["In a 5-task job, task 4 fails after tasks 1–3 took an hour. Best fix?", ["Re-run all 5 tasks", "Fix, then repair the run: re-run task 4 and what depends on it", "Delete the job"], 1, "A repair run re-runs only failed tasks and their dependants, reusing the finished work."],
    s: { h: 250, n: {
        t1: [80, 125, "1 ✓", "", "green", "dot", 54], t2: [200, 125, "2 ✓", "", "green", "dot", 54], t3: [320, 125, "3 ✓", "", "green", "dot", 54],
        t4: [440, 125, "4", "", "hot", "dot", 54], t5: [560, 125, "5", "waits", "muted", "dot", 54],
        r: [440, 225, "retry × 2", "then alert", "violet"] },
      e: [["t1", "t2"], ["t2", "t3"], ["t3", "t4"], ["t4", "t5"]],
      ph: [
        { b: "Fails", on: ["t4"], hide: ["r"], note: "Task 4 fails. Task 5 doesn't start." },
        { b: "Retries", show: ["r"], on: ["r"], e: [["t4", "r"]], note: "Set retries for flaky failures (a network blip). After the last retry, send an alert." },
        { b: "Repair run", on: ["t4", "t5"], flow: [["t3", "t4", "green", 2], ["t4", "t5", "green", 2]], note: "After fixing, repair: only tasks 4 and 5 run. 1–3 keep their results." } ] },
    p: ["Things fail. Each task can <b>retry</b> automatically, and the job can email or message you when it finally fails.",
        "After fixing the cause, a <b>repair run</b> re-runs only the failed tasks and the ones after them."],
    fp: "Redo only what's broken. Completed work is an asset; don't throw it away.",
    k: "Retries for blips, alerts for real failures, repair runs to resume." },
  { t: "What starts a job?", d: "scene",
    s: { h: 250, n: {
        a: [110, 50, "Schedule", "every day 02:00", "yellow"], b: [110, 130, "File arrival", "new files land", "blue"], c: [110, 210, "Table update", "source table changed", "violet"],
        j: [480, 130, "Job run", "", "hot", "box", 150] },
      e: [["a", "j"], ["b", "j"], ["c", "j"]],
      ph: [
        { b: "Time", on: ["a"], flow: [["a", "j", "yellow", 2]], note: "Cron-style schedule: fine when data arrives at a known time." },
        { b: "Data", on: ["b", "c"], flow: [["b", "j", "blue", 2], ["c", "j", "violet", 2]], note: "Trigger when data actually changes: no runs on empty days, no waiting when data is early." } ] },
    p: ["A job can run on a <b>schedule</b>, when <b>files arrive</b> in a location, when a <b>table is updated</b>, or continuously.",
        "Data-driven triggers run exactly when there's work, so they're both fresher and cheaper than guessing a time."],
    fp: "React to the event you care about, rather than polling a clock and hoping it's ready.",
    k: "Prefer data triggers when you can." },
], [
  { q: "In a job's DAG, two tasks without a dependency between them…", a: ["run one after another alphabetically", "can run in parallel", "can't be in the same job"], c: 1, w: "No arrow, no waiting." },
  { q: "What does a repair run do?", a: ["Re-runs the whole job", "Re-runs failed tasks and their dependants", "Deletes failed runs"], c: 1, w: "Finished tasks keep their results." },
  { q: "Data lands at random times each day. Best trigger?", a: ["Hourly schedule", "File arrival trigger", "Manual"], c: 1, w: "Run when the data is actually there." },
]);
