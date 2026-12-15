// Module: Compute
LESSON("clusters", [
  { t: "What's inside a cluster", d: "scene",
    s: { h: 290, n: {
        d: [320, 50, "Driver", "runs your notebook", "hot"],
        w1: [110, 170, "Worker 1", "4 cores", "blue"], w2: [320, 170, "Worker 2", "4 cores", "blue"], w3: [530, 170, "Worker 3", "4 cores", "blue"],
        r: [320, 265, "Databricks Runtime", "Spark + Delta + libraries", "violet", "box", 300, 42] },
      e: [["d", "w1"], ["d", "w2"], ["d", "w3"]],
      ph: [
        { b: "The machines", on: ["d", "w1", "w2", "w3"], note: "A cluster is cloud virtual machines: one driver plus workers. 3 workers × 4 cores = 12 tasks at once." },
        { b: "The software", on: ["r"], flow: [["d", "w1", "hot", 2], ["d", "w2", "hot", 2], ["d", "w3", "hot", 2]], note: "Every machine runs the same Databricks Runtime version, so your code behaves the same everywhere." } ] },
    p: ["A <b>cluster</b> is the driver and executors from lesson 1, made real: virtual machines rented from your cloud, all running the same <b>Databricks Runtime</b> (Spark, Delta Lake and common libraries, in a fixed version).",
        "You choose the machine type and how many workers. More cores means more tasks at once."],
    fp: "Parallel capacity = workers × cores per worker. That number caps how many tasks run at the same time.",
    k: "Cluster = driver + workers + one runtime version." },
  { t: "Autoscaling follows the work", d: "scene",
    q: ["A cluster is set to 2–8 workers. A big query arrives and tasks pile up. What happens?", ["Nothing, it stays at 2", "Workers are added, up to 8", "It jumps to 100 workers"], 1, "Autoscaling adds workers while tasks are waiting, never above the maximum you set."],
    s: { h: 260, n: {
        q: [90, 130, "Task queue", "", "hot", "box", 120, 150],
        w1: [280, 70, "W1", "", "blue", "dot"], w2: [280, 190, "W2", "", "blue", "dot"],
        w3: [400, 70, "W3", "", "blue", "dot"], w4: [400, 190, "W4", "", "blue", "dot"],
        w5: [520, 70, "W5", "", "blue", "dot"], w6: [520, 190, "W6", "", "blue", "dot"] },
      ph: [
        { b: "Quiet", hide: ["w3", "w4", "w5", "w6"], flow: [["q", "w1", "hot", 1], ["q", "w2", "hot", 1]], note: "Few tasks: the minimum (2 workers) is enough." },
        { b: "Rush", show: ["w3", "w4", "w5", "w6"], on: ["w3", "w4", "w5", "w6"], flow: [["q", "w1", "hot", 3], ["q", "w2", "hot", 3], ["q", "w3", "hot", 3], ["q", "w4", "hot", 3], ["q", "w5", "hot", 3], ["q", "w6", "hot", 3]], note: "Tasks are waiting, so workers are added, up to the maximum." },
        { b: "Calm again", hide: ["w3", "w4", "w5", "w6"], flow: [["q", "w1", "hot", 1], ["q", "w2", "hot", 1]], note: "Workers sit idle, so they are released. You stop paying for them." } ] },
    p: ["Work comes in waves. With <b>autoscaling</b> you set a minimum and a maximum number of workers, and Databricks adds workers when tasks queue up and removes idle ones."],
    fp: "Capacity should follow demand. Fixed capacity is either too small in a rush or wasted when quiet.",
    k: "Set min = what a quiet day needs, max = what you're willing to pay for in a rush." },
  { t: "All-purpose vs job compute", d: "scene",
    s: { h: 260, n: {
        a: [150, 80, "All-purpose cluster", "shared, interactive", "violet"],
        u1: [60, 200, "Lan", "", "muted", "dot"], u2: [150, 200, "Tom", "", "muted", "dot"], u3: [240, 200, "Mai", "", "muted", "dot"],
        j: [470, 80, "Job cluster", "made for one run", "green"],
        r: [470, 200, "Nightly job", "", "hot"] },
      e: [["u1", "a"], ["u2", "a"], ["u3", "a"]],
      ph: [
        { b: "Exploring", on: ["a"], flow: [["u1", "a", "violet", 1], ["u2", "a", "violet", 1], ["u3", "a", "violet", 1]], hide: ["j"], note: "People share one cluster from notebooks. It auto-terminates after an idle timeout you set." },
        { b: "Production", show: ["j"], on: ["j"], e: [["r", "j", "creates"]], flow: [["r", "j", "green", 2]], note: "A scheduled job gets its own cluster, which shuts down when the run ends. Cheaper DBU rate, nothing left running." } ] },
    p: ["<b>All-purpose</b> compute is for people: interactive notebooks, shared by a team, kept alive while people work.",
        "<b>Job</b> compute is for automation: created for a run, destroyed after it. It is billed at a lower rate. Rule of thumb: explore on all-purpose, schedule on job compute (or serverless)."],
    fp: "Pay for exactly the lifetime of the work. Interactive work needs a warm machine; scheduled work doesn't.",
    k: "Always set auto-termination on all-purpose clusters." },
], [
  { q: "A cluster has 5 workers with 8 cores each. How many tasks can run at once?", a: ["5", "8", "40"], c: 2, w: "Workers × cores = 5 × 8 = 40." },
  { q: "What does autoscaling do when workers sit idle?", a: ["Keeps them for later", "Removes them, down to the minimum", "Shuts the cluster down instantly"], c: 1, w: "Idle workers are released, but never below the minimum you set." },
  { q: "Which compute should a nightly scheduled pipeline use?", a: ["A shared all-purpose cluster", "Job compute or serverless", "The driver only"], c: 1, w: "Job compute lives only for the run and has a lower rate." },
]);

LESSON("photon", [
  { t: "One value at a time is slow", d: "bars",
    q: ["A CPU can apply one instruction to a batch of 8 numbers at once. Processing 8 values one by one instead is…", ["The same speed", "Up to 8× slower", "Faster"], 1, "Batch (vectorized) processing uses the whole CPU instruction. One-at-a-time wastes most of it."],
    s: { unit: "s", sets: [
      { b: "Sum 1 billion numbers", rows: [["Row at a time", 10, "muted"], ["Vectorized batches", 2, "green"]], note: "Illustrative. Modern CPUs can add a batch of numbers in one instruction, and batches keep data in fast caches." } ] },
    p: ["Classic Spark handles values one row at a time, through general-purpose Java code. Each value pays overhead.",
        "A <b>vectorized</b> engine works on a batch (a column chunk) at once. CPUs have instructions that process several numbers in one step, and tight loops over arrays use the CPU cache well."],
    fp: "Fixed overhead per item shrinks when items travel in batches.",
    k: "Batches beat single items: fewer instructions, better cache use." },
  { t: "Photon: same code, faster engine", d: "scene",
    s: { h: 260, n: {
        sql: [110, 130, "Your SQL / DataFrame", "", "muted"],
        o: [280, 130, "Optimizer", "builds a plan", "violet"],
        p: [480, 70, "Photon", "C++, vectorized", "hot"],
        s: [480, 200, "Spark engine", "fallback", "blue"] },
      e: [["sql", "o"]],
      ph: [
        { b: "Plan", on: ["o"], flow: [["sql", "o", "violet", 2]], note: "You don't change code. The plan is the same as before." },
        { b: "Run", e: [["o", "p", "most operators"], ["o", "s", "unsupported ones"]], flow: [["o", "p", "hot", 3], ["o", "s", "blue", 1]], on: ["p"], note: "Photon runs the operators it supports. Anything else falls back to regular Spark automatically." } ] },
    p: ["<b>Photon</b> is Databricks' vectorized engine written in C++. It runs the same SQL and DataFrame code; you just turn it on (it's on by default for SQL warehouses and serverless).",
        "It shines on scans, joins, aggregations and writes to Delta. If an operation isn't supported, that part runs on normal Spark."],
    fp: "Speed up the engine, not the user's code, and every existing query benefits.",
    k: "Photon: no code changes, faster SQL and DataFrames." },
  { t: "SQL warehouses serve many users", d: "scene",
    s: { h: 270, n: {
        b1: [80, 60, "Dashboard", "", "yellow"], b2: [80, 140, "BI tool", "", "yellow"], b3: [80, 220, "SQL editor", "", "yellow"],
        wh: [320, 140, "SQL warehouse", "Photon", "hot", "box", 170, 70],
        c2: [320, 240, "+1 cluster", "when busy", "hot"],
        t: [540, 140, "Delta tables", "", "green", "db", 130, 80] },
      e: [["b1", "wh"], ["b2", "wh"], ["b3", "wh"], ["wh", "t"]],
      ph: [
        { b: "Few users", on: ["wh"], flow: [["b1", "wh", "yellow", 1], ["wh", "t", "green", 2]], note: "A SQL warehouse is compute made only for SQL, with Photon on." },
        { b: "Monday 9 a.m.", show: ["c2"], on: ["c2"], e: [["wh", "c2"]], flow: [["b1", "wh", "yellow", 2], ["b2", "wh", "yellow", 2], ["b3", "wh", "yellow", 2]], note: "When queries queue, the warehouse adds whole clusters (up to your max) to serve more people at once." } ] },
    p: ["Analysts and dashboards send many small SQL queries at once. A <b>SQL warehouse</b> is compute tuned for that: Photon on, and it scales out by adding clusters when queries start to queue.",
        "Serverless SQL warehouses start in seconds, so they can shut down when nobody's querying."],
    fp: "Many users means many queries at once. Scale by number of queries, not just size of data.",
    k: "SQL warehouses: for BI and SQL. Clusters: for notebooks and code." },
], [
  { q: "Why is vectorized processing faster?", a: ["It skips some rows", "It processes values in batches, using CPU instructions and cache better", "It uses more machines"], c: 1, w: "Batches reduce per-value overhead." },
  { q: "What must you change in your SQL to use Photon?", a: ["Rewrite it in C++", "Nothing", "Add a PHOTON hint to every query"], c: 1, w: "Photon runs the same plans; unsupported parts fall back to Spark." },
  { q: "100 analysts query at 9 a.m. What does a SQL warehouse do?", a: ["Queues everyone on one cluster forever", "Adds clusters up to its maximum", "Refuses new queries"], c: 1, w: "It scales out by cluster count to handle concurrency." },
]);

LESSON("serverless", [
  { t: "Waiting for machines", d: "bars",
    q: ["Your report job runs for 2 minutes, but classic compute takes ~5 minutes to start. What share of the wait is startup?", ["About 30%", "About 70%", "About 5%"], 1, "5 of 7 minutes is startup. For short jobs, startup dominates."],
    s: { unit: "s", sets: [
      { b: "Time until code runs", rows: [["Classic cluster", 300, "muted"], ["Serverless", 10, "green"]], note: "Illustrative: classic clusters often take minutes to boot VMs; serverless draws from machines that are already warm." } ] },
    p: ["Classic compute boots fresh virtual machines in your cloud account for every cluster. That takes minutes.",
        "<b>Serverless</b> compute runs on machines Databricks keeps ready. Your code starts in seconds, and you don't pick machine types."],
    fp: "Startup time is a fixed cost per run. Keeping machines warm and sharing them spreads that cost across everyone.",
    k: "Serverless: seconds to start, no cluster settings." },
  { t: "Who owns the machines?", d: "scene",
    s: { h: 280, n: {
        ya: [160, 40, "Your cloud account", "", "muted", "text"],
        vm: [160, 130, "Classic cluster", "VMs you pay the cloud for", "blue", "box", 200, 60],
        da: [480, 40, "Databricks' account", "", "muted", "text"],
        pool: [480, 130, "Warm pool", "managed by Databricks", "green", "box", 200, 60],
        d: [320, 240, "Your data", "in your storage", "violet", "db", 150, 60] },
      e: [["vm", "d"], ["pool", "d"]],
      ph: [
        { b: "Classic", on: ["vm"], flow: [["d", "vm", "blue", 2]], note: "Two bills: the cloud for machines, Databricks for DBUs. You manage sizes, versions and idle time." },
        { b: "Serverless", on: ["pool"], flow: [["d", "pool", "green", 2]], note: "One bill in DBUs. Databricks sizes, patches and scales the machines; your data stays in your storage, governed by Unity Catalog." } ] },
    p: ["With <b>classic</b> compute the machines live in your cloud account. With <b>serverless</b> they live in Databricks' account and are shared securely across customers, while data access still goes through Unity Catalog.",
        "Serverless is available for notebooks, jobs, pipelines and SQL warehouses."],
    fp: "Whoever owns the machines does the work of sizing and patching them, and carries the cost of keeping them idle.",
    k: "Pick classic when you need custom machines or networking; otherwise serverless is simpler." },
], [
  { q: "Why does serverless compute start faster?", a: ["It uses smaller data", "It uses machines that are already running", "It skips Spark"], c: 1, w: "A warm pool removes VM boot time." },
  { q: "With classic compute, where do the virtual machines run?", a: ["In your own cloud account", "In Databricks' account", "On your laptop"], c: 0, w: "Classic = your account, your cloud bill for VMs." },
  { q: "Which job benefits most from serverless?", a: ["A 2-minute report run 20 times a day", "A 10-hour training run on a custom GPU image", "None"], c: 0, w: "Short, frequent runs pay startup cost over and over on classic compute." },
]);

LESSON("dbu", [
  { t: "What a DBU is", d: "scene",
    s: { h: 250, n: {
        m: [100, 120, "Compute", "size × hours", "blue"],
        u: [300, 120, "DBUs", "units used", "violet", "dot", 70],
        r: [470, 60, "× price per DBU", "depends on type", "muted"],
        b: [470, 190, "Databricks bill", "", "hot"] },
      e: [["m", "u"], ["u", "b"], ["r", "b"]],
      ph: [
        { b: "Count units", on: ["u"], flow: [["m", "u", "blue", 3]], note: "Bigger machines and more hours = more DBUs. A DBU is a normalised unit of processing." },
        { b: "Price them", on: ["b"], flow: [["u", "b", "violet", 2], ["r", "b", "muted", 1]], note: "Different compute types have different prices per DBU (job compute is cheaper than all-purpose). Classic compute also adds the cloud's VM bill." } ] },
    p: ["Databricks charges in <b>DBUs</b> (Databricks Units). Each kind of compute burns DBUs per hour based on its size.",
        "Bill = DBUs × price per DBU. The price depends on the compute type (jobs, all-purpose, SQL, serverless), your plan and your cloud."],
    fp: "Cost = rate × size × time. Every saving reduces one of those three.",
    k: "Know your three levers: cheaper type, smaller size, less time." },
  { t: "Play with the bill", d: "dbu",
    q: ["4 workers busy 3 hours a day, but the cluster never shuts down. Roughly what share of the bill is idle time?", ["About 10%", "About 50%", "About 85%"], 2, "Busy 3 of 24 hours: 21/24 ≈ 87% pays for nothing."],
    p: ["Move the sliders. The biggest waste isn't machine size, it's <b>idle time</b>: a cluster left running all night.",
        "Turn auto-terminate off and watch the red bar."],
    fp: "Time is the multiplier on everything else. Cutting idle hours beats any discount.",
    k: "Auto-terminate, job compute, right-size, then Photon. In that order." },
], [
  { q: "What is a DBU?", a: ["A dollar", "A normalised unit of compute used, priced per compute type", "A data file"], c: 1, w: "Bill = DBUs × price per DBU." },
  { q: "Which change usually saves the most on an interactive cluster?", a: ["Auto-termination when idle", "A different font", "Fewer notebooks"], c: 0, w: "Idle hours are often most of the bill." },
  { q: "Same work, same machines: which is cheaper per DBU?", a: ["All-purpose compute", "Job compute", "They're always equal"], c: 1, w: "Job compute has a lower rate than all-purpose." },
]);
