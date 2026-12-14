// Module: Analytics and AI
LESSON("dbsql", [
  { t: "From question to chart", d: "scene",
    q: ["The same dashboard query runs again a minute later and the table hasn't changed. What's fastest?", ["Re-scan the table", "Return the cached result", "Restart the warehouse"], 1, "Nothing changed, so the earlier result is still correct and can be served instantly."],
    s: { h: 260, n: {
        d: [90, 130, "Dashboard", "", "yellow"],
        w: [300, 130, "SQL warehouse", "", "hot"],
        c: [300, 235, "Result cache", "", "violet"],
        t: [520, 130, "gold.revenue", "", "green", "db", 130, 80] },
      e: [["d", "w"], ["w", "t"], ["w", "c"]],
      ph: [
        { b: "First query", flow: [["d", "w", "yellow", 1], ["w", "t", "green", 3]], on: ["w"], note: "The warehouse reads the table (skipping files it doesn't need) and returns the chart's data." },
        { b: "Same query again", on: ["c"], flow: [["d", "w", "yellow", 1], ["c", "w", "violet", 2]], note: "The table version hasn't changed, so the cached result is returned without reading data." } ] },
    p: ["<b>Databricks SQL</b> is the analyst side of the platform: a SQL editor, <b>AI/BI dashboards</b> and alerts, all running on SQL warehouses over the same Delta tables engineers built.",
        "Repeated queries hit a <b>result cache</b>, which is valid until the underlying table version changes."],
    fp: "If the input hasn't changed, the answer hasn't either. Reuse it.",
    k: "Dashboards query gold tables through a SQL warehouse." },
  { t: "Ask in plain language", d: "scene",
    s: { h: 260, n: {
        u: [110, 130, "Revenue in VN?", "plain-language question", "yellow"],
        g: [320, 130, "Genie", "knows your tables", "violet"],
        s: [320, 240, "SELECT SUM(amount) …", "generated SQL", "muted", "text"],
        a: [540, 130, "$1.2M", "+ the SQL to check", "green"] },
      e: [["u", "g"], ["g", "a"]],
      ph: [
        { b: "Ask", flow: [["u", "g", "yellow", 2]], on: ["g"], note: "A business user types a question." },
        { b: "Answer", show: ["s"], on: ["a"], flow: [["g", "a", "green", 2]], note: "Genie writes SQL against tables it's been given (with their descriptions), runs it with the user's own permissions and shows the query." } ] },
    p: ["<b>Genie</b> lets business users ask questions in plain language. It turns them into SQL over a set of tables a data team has curated, and shows the SQL so answers can be checked.",
        "It runs as the person asking, so Unity Catalog permissions still apply."],
    fp: "A tool is only as good as what it knows about your data. Good table and column descriptions make AI answers better.",
    k: "Curate the tables and describe the columns; then let people ask." },
], [
  { q: "What do Databricks dashboards run their queries on?", a: ["A SQL warehouse", "The driver of a job", "The user's laptop"], c: 0, w: "SQL warehouses serve BI and SQL." },
  { q: "When is a cached query result no longer used?", a: ["After a fixed 1 second", "When the underlying table changes", "Never"], c: 1, w: "A new table version invalidates the cached answer." },
  { q: "Whose permissions does Genie use to run a query?", a: ["An admin's", "The person asking", "None"], c: 1, w: "Unity Catalog rules still apply per user." },
]);

LESSON("mlflow", [
  { t: "Remember every try", d: "bars",
    q: ["You trained 30 models last week without logging. Which one was best, and with what settings?", ["Easy, it's in my head", "You can't know reliably", "The latest one"], 1, "Without records, comparisons are guesses. That's why experiments are logged."],
    s: { unit: "%", sets: [
      { b: "Accuracy by run", rows: [["run 1 · depth 3", 81, "muted"], ["run 2 · depth 6", 88, "blue"], ["run 3 · depth 12", 84, "muted"], ["run 4 · depth 6, more data", 91, "green"]], note: "Each run logged its parameters (depth), metrics (accuracy) and the model file. Sorting picks the winner." } ] },
    p: ["Machine learning is trial and error: change a setting, train, measure. After 30 tries nobody remembers which settings gave which score.",
        "<b>MLflow</b> tracking logs each <b>run</b>'s parameters, metrics and model files into an <b>experiment</b>, so you compare runs in a table instead of from memory."],
    fp: "Experiments you can't compare are wasted. Record inputs and outputs every time.",
    k: "mlflow.autolog() logs most of it automatically." },
  { t: "Register the winner", d: "scene",
    s: { h: 260, n: {
        r: [90, 130, "best run", "", "green"],
        m: [310, 130, "prod.ml.churn", "model in Unity Catalog", "violet", "box", 200, 60],
        v1: [530, 60, "version 1", "", "muted"], v2: [530, 130, "version 2", "@champion", "hot"], v3: [530, 210, "version 3", "@challenger", "blue"] },
      e: [["r", "m"], ["m", "v1"], ["m", "v2"], ["m", "v3"]],
      ph: [
        { b: "Register", on: ["m"], flow: [["r", "m", "green", 2]], hide: ["v3"], note: "Registering creates a new version of a named model in Unity Catalog: same permissions and lineage as tables." },
        { b: "Promote", show: ["v3"], on: ["v2", "v3"], note: "Aliases like @champion mark the version in use. Promoting = moving the alias. Apps load models:/prod.ml.churn@champion." } ] },
    p: ["A good run becomes a <b>registered model</b> in Unity Catalog, e.g. <code>prod.ml.churn</code>. Each registration adds a version.",
        "<b>Aliases</b> name the version currently in use (<code>@champion</code>). Rolling back is moving the alias, not redeploying code."],
    fp: "Point users at a name, not a file. Then you can swap what the name means without breaking them.",
    k: "Runs → registered model versions → alias marks production." },
  { t: "GenAI needs tracing", d: "scene",
    s: { h: 260, n: {
        q: [80, 130, "question", "", "yellow", "dot", 70],
        r: [250, 60, "retrieve docs", "320 ms", "blue"], l: [250, 200, "LLM call", "1.8 s · 900 tokens", "violet"],
        a: [470, 130, "answer", "", "green", "dot", 70],
        t: [470, 240, "trace + quality scores", "", "hot", "text"] },
      e: [["q", "r"], ["r", "l"], ["l", "a"]],
      ph: [
        { b: "Run", flow: [["q", "r", "yellow", 1], ["r", "l", "blue", 1], ["l", "a", "violet", 1]], note: "An AI app chains several steps." },
        { b: "Trace", show: ["t"], on: ["r", "l"], note: "MLflow tracing records each step's inputs, outputs, time and tokens, and evaluation scores answers, so you can see why a bad answer happened." } ] },
    p: ["For GenAI apps the \"model\" is a chain: retrieve documents, call an LLM, maybe call tools. When an answer is wrong, you need to see which step went wrong.",
        "MLflow handles this with <b>tracing</b> and <b>evaluation</b> (central in MLflow 3): every step's inputs, outputs and timings, plus quality scores for answers."],
    fp: "To debug a chain, record every link.",
    k: "Classic ML: track runs. GenAI: also trace and evaluate." },
], [
  { q: "What does an MLflow run record?", a: ["Only the final model", "Parameters, metrics and artifacts like the model", "The developer's name only"], c: 1, w: "Everything needed to compare and reproduce." },
  { q: "How do you roll back to a previous model version in production?", a: ["Retrain", "Move the @champion alias to the old version", "Delete the newest version and hope"], c: 1, w: "Apps load by alias, so moving it switches versions." },
  { q: "Your chatbot gave a wrong answer. What helps find which step failed?", a: ["MLflow tracing", "A bigger cluster", "Turning off logging"], c: 0, w: "Traces show each step's inputs and outputs." },
]);

LESSON("vector", [
  { t: "Meaning as numbers", d: "vectors",
    q: ["\"puppy\" and \"dog\" become lists of numbers. Where should they land?", ["Far apart", "Close together", "Exactly the same spot"], 1, "Similar meaning → similar numbers → nearby points."],
    p: ["An <b>embedding</b> model turns text into a <b>vector</b>: a list of numbers (often hundreds or thousands). Texts with similar meaning get vectors that are close together.",
        "Click a question: we find the nearest points. That's <b>vector search</b>: searching by meaning, not by matching words."],
    fp: "If meaning becomes position, \"find similar\" becomes \"find nearby\", which computers do fast.",
    k: "Vector search finds by meaning: \"Vietnamese soup\" finds \"pho\"." },
  { t: "RAG: answer from your documents", d: "scene",
    s: { h: 280, n: {
        q: [70, 140, "Question", "", "yellow", "dot", 66],
        e: [210, 60, "Embed", "", "muted"],
        i: [380, 60, "Vector index", "your docs", "blue"],
        d: [380, 200, "Top 3 passages", "", "blue", "doc", 64],
        l: [560, 140, "LLM", "answers using them", "violet", "box", 120] },
      ph: [
        { b: "Find", e: [["q", "e"], ["e", "i"]], flow: [["q", "e", "yellow", 1], ["e", "i", "muted", 1]], on: ["i"], note: "The question is embedded and the nearest document chunks are found." },
        { b: "Ground", e: [["i", "d"], ["d", "l"], ["q", "l"]], flow: [["i", "d", "blue", 2], ["d", "l", "blue", 2]], on: ["d"], note: "Those passages are pasted into the LLM's prompt with the question." },
        { b: "Answer", on: ["l"], note: "The LLM answers from your facts and can cite them, instead of guessing from training data." } ] },
    p: ["An LLM only knows its training data, not your company's documents. <b>RAG</b> (retrieval-augmented generation) fixes that: retrieve relevant passages first, then let the LLM answer using them.",
        "On Databricks the retrieval part is <b>vector search</b> (recently renamed Databricks AI Search), with indexes stored and governed in Unity Catalog."],
    fp: "A model can only be right about facts it's shown. Show it the right facts at question time.",
    k: "RAG = search, then generate." },
  { t: "Keep the index fresh", d: "scene",
    s: { h: 250, n: {
        t: [110, 130, "docs table", "Delta, change feed on", "green", "db", 150, 80],
        s: [320, 130, "Sync", "only changed rows", "violet"],
        i: [520, 130, "Vector index", "", "blue"] },
      e: [["t", "s"], ["s", "i"]],
      ph: [
        { b: "Initial build", flow: [["t", "s", "green", 4], ["s", "i", "violet", 4]], note: "Every row's text is embedded once." },
        { b: "A doc changes", on: ["s"], flow: [["t", "s", "green", 1], ["s", "i", "violet", 1]], note: "A Delta Sync index follows the table's changes and re-embeds only new or updated rows." } ] },
    p: ["Documents change. Re-embedding everything nightly is slow and costly.",
        "A <b>Delta Sync index</b> is linked to a Delta table and updates incrementally from the table's changes, the same CDC idea from the storage module."],
    fp: "Update work should scale with what changed, not with the size of everything.",
    k: "Source table → sync → index. Change the table, the index follows." },
], [
  { q: "What is an embedding?", a: ["A compressed file", "A vector of numbers representing meaning", "A database index on a column"], c: 1, w: "Similar meanings give nearby vectors." },
  { q: "In RAG, what happens before the LLM answers?", a: ["Relevant passages are retrieved and added to the prompt", "The LLM is retrained", "The question is translated"], c: 0, w: "Retrieve, then generate." },
  { q: "A Delta Sync index updates how?", a: ["Re-embeds every row each time", "Incrementally, from changes in the source table", "Never"], c: 1, w: "It follows the Delta table's changes." },
]);

LESSON("serving", [
  { t: "A model behind a URL", d: "scene",
    q: ["Traffic to a model endpoint drops to zero overnight. With scale-to-zero on, what do you pay for?", ["Full capacity all night", "Nothing while idle (first request then waits to warm up)", "Double"], 1, "Scale-to-zero removes idle capacity; the trade-off is a slower first request."],
    s: { h: 270, n: {
        a1: [80, 70, "App", "", "yellow"], a2: [80, 200, "App", "", "yellow"],
        e: [290, 135, "Endpoint", "/serving-endpoints/churn", "hot", "box", 220, 60],
        r1: [530, 60, "replica", "", "blue", "dot", 50], r2: [530, 135, "replica", "", "blue", "dot", 50], r3: [530, 210, "replica", "", "blue", "dot", 50] },
      e: [["a1", "e"], ["a2", "e"]],
      ph: [
        { b: "Quiet", hide: ["r2", "r3"], flow: [["a1", "e", "yellow", 1], ["e", "r1", "blue", 1]], e: [["e", "r1"]], note: "One replica of the model answers requests." },
        { b: "Busy", show: ["r2", "r3"], on: ["r2", "r3"], e: [["e", "r2"], ["e", "r3"]], flow: [["a1", "e", "yellow", 3], ["a2", "e", "yellow", 3], ["e", "r1", "blue", 2], ["e", "r2", "blue", 2], ["e", "r3", "blue", 2]], note: "More requests → more replicas, automatically." },
        { b: "Night", hide: ["r1", "r2", "r3"], note: "No traffic → scale to zero. You stop paying; the next request waits briefly while a replica starts." } ] },
    p: ["Apps need predictions in milliseconds, over HTTP. <b>Model Serving</b> puts a registered model behind an <b>endpoint</b> (a URL) and runs it on serverless compute that scales with traffic.",
        "The same endpoints serve your own models, open foundation models and external LLMs."],
    fp: "Capacity should follow traffic, including down to zero.",
    k: "Register → serve → call the URL." },
  { t: "Real-time or batch?", d: "bars",
    s: { sets: [
      { b: "Cost for 1M predictions", unit: "× cost", rows: [["Real-time endpoint", 5, "hot"], ["Batch job", 1, "green"]], note: "Illustrative relative cost. Batch shares one job across all rows; real-time keeps capacity ready for each request." },
      { b: "Wait for one answer", unit: "s", rows: [["Real-time endpoint", 0.05, "green"], ["Batch job", 3600, "hot"]], note: "Real-time answers in milliseconds. Batch answers when the next run finishes, possibly hours later." } ] },
    p: ["Not every prediction must be instant. Scoring every customer's churn risk overnight is a <b>batch</b> job: cheaper, simpler.",
        "Use an endpoint only when a person or app is waiting for the answer right now."],
    fp: "Pay for speed only where someone is waiting.",
    k: "Nightly scores: batch. Live user requests: endpoint." },
], [
  { q: "What does Model Serving give your app?", a: ["A URL that returns predictions", "A CSV export", "A dashboard"], c: 0, w: "Endpoints are HTTP APIs in front of models." },
  { q: "What's the trade-off of scale-to-zero?", a: ["Higher cost", "A slower first request after idle", "Lower accuracy"], c: 1, w: "A replica must start before answering." },
  { q: "Score 10M customers once a day. Best choice?", a: ["Real-time endpoint called 10M times", "A batch job", "Excel"], c: 1, w: "No one is waiting per row; batch is cheaper." },
]);
