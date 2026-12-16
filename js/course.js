// Course data: modules -> lessons -> steps.
// A step: { t: title, p: [paragraphs (HTML)], fp: first-principle line, k: takeaway, d: diagram id }
// A lesson with no steps is planned ("soon") and shows only in the map.
window.COURSE = [
  {
    name: "Foundations", blurb: "Why this platform exists at all, and the engine underneath it.",
    lab: { file: "01-foundations-spark.py", title: "Spark in your hands", mins: 15, what: "Watch lazy plans, partitions and shuffles happen." },
    lessons: [
      { id: "why", title: "Why Databricks exists", steps: [
        { t: "One computer hits a wall", d: "oneMachine",
          p: ["Start with the simplest possible setup: one computer reading a file from its disk.",
              "A good disk reads about <b>200 MB every second</b>. That sounds fast until the file is 10 TB. Drag the sliders and watch the clock."],
          fp: "Time = data size ÷ read speed. You can't make one disk much faster, so the only lever left is <i>more disks reading at once</i>.",
          k: "Big data is a time problem before it is a storage problem." },
        { t: "Split the work", d: "split",
          q: ["One machine needs 14 hours. How long with 8 machines, each reading 1/8 of the file?", ["About 14 hours, the file is the same size", "About 1.7 hours", "About 8 minutes"], 1, "14 ÷ 8 ≈ 1.7. Each machine reads only its slice, at the same time as the others."],
          p: ["If one machine needs 14 hours, 8 machines each reading 1/8 of the file need about 1.7 hours. 100 machines would need about 8 minutes.",
              "So we cut the file into <b>partitions</b> and hand one to each worker. Each worker reads only its slice, in parallel."],
          fp: "Work that can be divided into independent pieces finishes in (total ÷ workers) time.",
          k: "A partition is just a slice of data that one worker can handle alone." },
        { t: "Someone has to coordinate", d: "driverExec",
          p: ["100 workers need a boss: who reads which slice? what if a worker dies? how are the answers combined?",
              "In Apache Spark (the engine inside Databricks) the boss is the <b>driver</b> and the workers are <b>executors</b>. The driver turns your code into small <b>tasks</b>, sends them out, and collects the results."],
          fp: "Parallel work needs a planner (driver) and doers (executors). Your code runs on the planner; the heavy lifting runs on the doers.",
          k: "Driver = plans and collects. Executors = read and compute." },
        { t: "Keep data and machines apart", d: "storageCompute",
          p: ["Machines are expensive when they sit idle. Data must live forever. So split them:",
              "Data lives in cheap <b>cloud object storage</b> (S3, ADLS, GCS). A <b>cluster</b> of machines appears when you need it, reads the data, and disappears."],
          fp: "Pay for storage all the time (cheap), pay for compute only while it runs (expensive).",
          k: "Storage is permanent, compute is temporary. This is the cost model of the whole platform." },
        { t: "Plain files break under pressure", d: "brokenLake",
          q: ["A job writes 4 files and crashes after 2. A report reads the folder. What does it get?", ["An error message", "Half the data, with no warning", "The old data from before the job"], 1, "The folder just lists whatever files exist. Nothing marks the write as unfinished."],
          p: ["A folder of files in object storage is a <b>data lake</b>. It is cheap and huge, but it has no rules.",
              "If a job writes 4 files and crashes after 2, readers see half a table. Two writers at once can overwrite each other. Press the button."],
          fp: "A folder listing is not a promise. Without a single source of truth, readers can't tell finished data from half-written data.",
          k: "Lakes are cheap but unreliable. Warehouses are reliable but closed and costly." },
        { t: "Add a log: Delta Lake", d: "deltaLog",
          p: ["Fix: next to the data files keep a tiny folder, <code>_delta_log</code>. Each change writes <b>one</b> numbered JSON file listing which data files are now in the table.",
              "Readers ignore any data file not named in the log. A crashed write never gets its log entry, so it is invisible. Old log entries let you <b>time travel</b>."],
          fp: "Writing one small file is atomic: it either exists or it doesn't. Turn every table change into exactly one small file and the whole change becomes atomic.",
          k: "Delta table = Parquet data files + an ordered log of commits." },
        { t: "Lake + warehouse = lakehouse", d: "lakehouse",
          p: ["Put Delta Lake's guarantees on top of cheap object storage and you get warehouse-like reliability at lake-like cost, in open formats any tool can read.",
              "That combination is called a <b>lakehouse</b>."],
          fp: "Reliability came from the log, not from a closed database. So you can keep open, cheap storage and still get transactions.",
          k: "One copy of data serves BI, data engineering and ML." },
        { t: "So what is Databricks?", d: "platform",
          p: ["Databricks is a managed platform that stacks these ideas for you: your cloud storage at the bottom, Delta Lake for reliable tables, Spark and Photon to compute, <b>Unity Catalog</b> to govern who sees what, and a workspace with notebooks, SQL, jobs and ML on top.",
              "You bring data and questions; it starts and stops the machines."],
          fp: "Every layer exists to solve one problem from the earlier steps: cost (cheap storage), reliability (the log), time (parallel compute), access (who sees what) and people (one place to work).",
          k: "Each layer = one problem solved." },
        { t: "Check yourself", d: "quiz", quiz: "why",
          p: ["Three quick questions. Answer from first principles, not memory."],
          k: "Got one wrong? Jump back with the step bar below." }
      ]},
      { id: "spark", title: "Spark in pictures", steps: [
        { t: "Data is a deck of partitions", d: "partitions",
          p: ["Spark never sees a table as one thing. It sees a list of partitions, each a chunk of rows.",
              "More partitions means more parallel tasks, up to the number of CPU cores you have. Slide to change both."],
          fp: "Parallelism = min(partitions, cores). Too few partitions leave cores idle; too many add overhead.",
          k: "Aim for partitions of roughly 100–200 MB, a few per core." },
        { t: "Lazy: plan first, run later", d: "lazy",
          q: ["You write df.filter(...).select(...) and press run. How much data does Spark read?", ["None yet", "Only the filtered rows", "The whole table"], 0, "filter and select only add to the plan. Spark waits for an action like count()."],
          p: ["<code>filter</code>, <code>select</code>, <code>join</code> are <b>transformations</b>: Spark only writes them into a plan.",
              "Nothing runs until an <b>action</b> such as <code>count()</code>, <code>show()</code> or <code>write</code>. Then the optimizer sees the whole plan and can reorder it, for example filtering before reading unneeded columns."],
          fp: "If you see the whole recipe before cooking, you can skip steps nobody asked for.",
          k: "Transformations build a plan. Actions run it." },
        { t: "The shuffle: the expensive move", d: "shuffle",
          q: ["You count sales per country. Rows for Vietnam sit on all 3 machines. What must happen first?", ["Each machine counts its own rows, done", "Rows for the same country move to one machine", "Spark reads the table again"], 1, "To count a country as one group, its rows must meet on one machine. Moving them is the shuffle."],
          p: ["Some operations need rows that share a key on the same machine: <code>groupBy</code>, <code>join</code>, <code>orderBy</code>.",
              "So every executor sends rows across the network to the executor that owns each key. This is a <b>shuffle</b>, and it is usually the slowest part of a job."],
          fp: "Network is ~100× slower than memory. Any step that moves every row over the network dominates the runtime.",
          k: "Narrow ops (filter, map) stay local. Wide ops (group, join) shuffle." },
        { t: "Check yourself", d: "quiz", quiz: "spark",
          p: ["Three questions on partitions, laziness and shuffles."],
          k: "Next up: Delta Lake in depth." }
      ]},
    ]
  },
  { name: "Lakehouse storage", blurb: "How tables are really stored and kept correct.",
    lab: { file: "02-storage-delta.py", title: "Delta Lake by hand", mins: 20, what: "Commits, time travel, MERGE, change feed, OPTIMIZE." },
    lessons: [
      { id: "parquet", title: "Rows vs columns: Parquet" },
      { id: "delta", title: "Delta log: commits and conflicts" },
      { id: "merge", title: "Time travel, MERGE and change feeds" },
      { id: "layout", title: "File layout: OPTIMIZE and liquid clustering" } ] },
  { name: "Compute", blurb: "Where your code runs and what it costs.",
    lab: { file: "03-compute-cost.py", title: "Time is money", mins: 15, what: "Measure scaling, see file skipping, turn seconds into DBUs." },
    lessons: [
      { id: "clusters", title: "Clusters and autoscaling" },
      { id: "photon", title: "Photon and SQL warehouses" },
      { id: "serverless", title: "Serverless compute" },
      { id: "dbu", title: "The cost model: DBUs" } ] },
  { name: "Data engineering", blurb: "Moving raw data to trusted tables, continuously.",
    lab: { file: "04-engineering-medallion.py", title: "Bronze, silver, gold with Auto Loader", mins: 25, what: "Ingest only new files, clean, aggregate, schedule." },
    lessons: [
      { id: "medallion", title: "Medallion: bronze, silver, gold" },
      { id: "autoloader", title: "Auto Loader: ingest new files only" },
      { id: "streaming", title: "Structured Streaming: a table that grows" },
      { id: "pipelines", title: "Lakeflow Declarative Pipelines" },
      { id: "jobs", title: "Lakeflow Jobs: orchestration" } ] },
  { name: "Governance", blurb: "Who can see what, and where data came from.",
    lab: { file: "05-governance-unity-catalog.py", title: "Unity Catalog hands-on", mins: 20, what: "Grants, column masks, row filters, volumes, lineage." },
    lessons: [
      { id: "uc", title: "Unity Catalog: catalog.schema.table" },
      { id: "grants", title: "Permissions, lineage and audit" },
      { id: "volumes", title: "Files, volumes and external locations" } ] },
  { name: "Analytics and AI", blurb: "Answering questions and serving models.",
    lab: { file: "06-analytics-ai.py", title: "SQL, MLflow and retrieval", mins: 25, what: "Window functions, tracked models, RAG retrieval from scratch." },
    lessons: [
      { id: "dbsql", title: "Databricks SQL and dashboards" },
      { id: "mlflow", title: "MLflow: track, register, deploy" },
      { id: "vector", title: "Vector search and RAG" },
      { id: "serving", title: "Model Serving" } ] },
  { name: "Production", blurb: "Ship, tune and own it.",
    lab: { file: "07-production-capstone.py", title: "Tune it, ship it, prove it", mins: 30, what: "Fix skew, read AQE, write a bundle, pass the capstone checks." },
    lessons: [
      { id: "bundles", title: "CI/CD with Declarative Automation Bundles" },
      { id: "tuning", title: "Tuning: skew, spill and AQE" },
      { id: "capstone", title: "Capstone: a lakehouse end to end" } ] },
];

window.QUIZ = {
  why: [
    { q: "A 1 TB file, a disk reading 200 MB/s. Roughly how long on one machine?",
      a: ["About 1.4 hours", "About 8 minutes", "About 14 hours"], c: 0,
      w: "1,000,000 MB ÷ 200 MB/s = 5,000 s ≈ 1.4 h." },
    { q: "Why does Databricks keep data in object storage instead of on the cluster's disks?",
      a: ["Object storage is faster than local disk", "So clusters can shut down without losing data, and you stop paying for idle machines", "Spark can't read local disks"], c: 1,
      w: "Separating storage from compute lets compute be temporary." },
    { q: "A Delta write crashes after writing 2 of 4 data files. What do readers see?",
      a: ["Half the new rows", "An error", "The previous version, unchanged"], c: 2,
      w: "No commit file was written, so the new data files aren't in the log and are ignored." },
  ],
  spark: [
    { q: "You have 8 cores and 2 partitions. How many tasks run at once?",
      a: ["8", "2", "16"], c: 1, w: "Parallelism = min(partitions, cores) = 2. Six cores sit idle." },
    { q: "You call df.filter(...).select(...). How much data has Spark read so far?",
      a: ["None", "The filtered rows", "The whole table"], c: 0, w: "Both are transformations. Nothing runs until an action." },
    { q: "Which of these causes a shuffle?",
      a: ["filter(amount > 10)", "groupBy(country).count()", "select(name)"], c: 1,
      w: "Grouping needs all rows of a key on one machine, so rows move across the network." },
  ],
};

// Lesson files call LESSON(id, steps, quiz). A "Check yourself" quiz step is added automatically.
window.LESSON = (id, steps, quiz) => {
  const l = window.COURSE.flatMap(m => m.lessons).find(x => x.id === id);
  if (!l) throw new Error("Unknown lesson " + id);
  l.steps = [...steps, { t: "Check yourself", d: "quiz", quiz: id, p: ["Three quick questions. Answer from first principles, not memory."], k: "Got one wrong? Jump back with the step bar below." }];
  window.QUIZ[id] = quiz;
};
