// Module: Lakehouse storage
LESSON("parquet", [
  { t: "Analytics reads columns, not rows", d: "rowcol",
    q: ["A table has 4 columns, stored column by column. You ask SUM(amount). Roughly how much of the file must be read?", ["All of it", "About a quarter", "Nothing, it's cached"], 1, "Only the amount column is needed, and it sits together in one place."],
    p: ["An app showing one customer needs a whole <b>row</b>. Analytics asks the opposite: \"total sales\" needs one column across millions of rows.",
        "A CSV stores row after row, so to add up one column you still read every byte. <b>Parquet</b> stores each column together, so you read only the columns the query names. Switch the layout and the query."],
    fp: "Reading costs time per byte touched. Store together what is read together.",
    k: "Row files suit apps that fetch whole records. Column files suit analytics." },
  { t: "Same values squeeze well", d: "bars",
    s: { unit: "MB", sets: [
      { b: "Whole table", rows: [["CSV text", 1000, "muted"], ["Parquet", 200, "green"]], note: "Typical 3–10× smaller; depends on the data. Illustrative numbers." },
      { b: "Country column", rows: [["CSV text", 100, "muted"], ["Parquet", 4, "green"]], note: "Few distinct values (VN, US, JP…) repeat millions of times: store each once, then tiny codes." } ] },
    p: ["Inside one column every value has the same type, and values repeat: VN, VN, US, VN…",
        "Parquet writes each distinct value once (dictionary encoding) and long repeats as \"VN × 5,000\" (run-length encoding), then compresses. Smaller files mean less to read from storage."],
    fp: "Repetition only needs describing once. Putting similar things next to each other exposes the repetition.",
    k: "Columnar = less to read + better compression." },
  { t: "Files carry their own index", d: "scene",
    s: { h: 290, n: {
        f: [320, 40, "Footer", "min/max per chunk", "violet"],
        r1: [130, 150, "Row group 1", "amount 8 … 30", "blue"],
        r2: [320, 150, "Row group 2", "amount 12 … 45", "blue"],
        r3: [510, 150, "Row group 3", "amount 50 … 90", "blue"],
        q: [320, 255, "WHERE amount > 40", "", "hot"] },
      e: [["f", "r1"], ["f", "r2"], ["f", "r3"]],
      ph: [
        { b: "Read footer", on: ["f"], note: "A Parquet file is split into row groups. The footer stores each column's min and max per group." },
        { b: "Query amount > 40", show: ["q"], on: ["r2", "r3"], flow: [["q", "r2", "hot", 2], ["q", "r3", "hot", 2]], note: "Group 1's max is 30, so no row can match: it is skipped without being read." } ] },
    p: ["Every Parquet file ends with a small <b>footer</b>: the schema plus the minimum and maximum of each column in each chunk of rows.",
        "A query reads the footer first, then skips chunks that can't contain a match. This is called <b>data skipping</b>."],
    fp: "A tiny summary can prove a chunk is irrelevant without opening it.",
    k: "Min/max stats turn \"read everything\" into \"read what could match\"." },
], [
  { q: "Why is Parquet faster than CSV for SUM(amount)?", a: ["It reads only the amount column", "It caches the whole file in memory", "It uses more machines"], c: 0, w: "Columns are stored together, so the other columns' bytes are never read." },
  { q: "Which column compresses best?", a: ["A unique ID per row", "Country, with 5 possible values", "A free-text comment"], c: 1, w: "Few distinct values repeat a lot, so dictionary and run-length encoding shrink it most." },
  { q: "A chunk's footer says amount ranges 5 to 20. Query: amount > 100. What happens?", a: ["The chunk is read and filtered", "The chunk is skipped", "The query fails"], c: 1, w: "Max is 20, so nothing can match. Skipped without reading." },
]);

LESSON("delta", [
  { t: "A table is its log, replayed", d: "scene",
    s: { h: 300, n: {
        l0: [90, 60, "000.json", "add p1, p2", "", "doc"], l1: [90, 150, "001.json", "add p3", "", "doc"], l2: [90, 240, "002.json", "remove p1, add p4", "", "doc"],
        r: [330, 150, "Reader", "replays the log", "blue"],
        s: [550, 150, "Current files", "p2, p3, p4", "green"],
        c: [330, 50, "Checkpoint", "summary of 000–009", "violet"] },
      ph: [
        { b: "Replay the log", flow: [["l0", "r", "blue", 1], ["l1", "r", "blue", 1], ["l2", "r", "blue", 1], ["r", "s", "green", 2]], on: ["r"], note: "Start empty. Add p1, p2. Add p3. Remove p1, add p4. Result: p2, p3, p4." },
        { b: "Add a checkpoint", show: ["c"], on: ["c"], flow: [["c", "r", "violet", 2]], note: "Every so many commits, Delta writes a checkpoint: the whole state in one Parquet file. Readers start there instead of from 000." } ] },
    p: ["A Delta table's truth is its <code>_delta_log</code>. To find which data files make up the table, a reader starts empty and applies every log entry in order.",
        "After thousands of commits that gets slow, so Delta periodically writes a <b>checkpoint</b> that sums up the state so far."],
    fp: "Current state = starting state + every change since. A periodic snapshot saves replaying from the very beginning.",
    k: "Data files hold rows. The log decides which files count." },
  { t: "Two writers, one number", d: "scene",
    q: ["Two jobs try to create 005.json at the same moment. What does the storage allow?", ["Both files are written", "Only the first; the second must retry", "The files are merged"], 1, "Delta writes a commit only if that file doesn't exist yet. The loser must try again."],
    s: { h: 280, n: {
        a: [100, 70, "Writer A", "", "blue"], b: [100, 210, "Writer B", "", "violet"],
        v4: [330, 140, "004.json", "current version", "", "doc"],
        v5: [520, 70, "005.json", "A's commit", "blue", "doc"],
        v6: [520, 210, "006.json", "B's retry", "violet", "doc"] },
      ph: [
        { b: "Both read v4", flow: [["v4", "a", "muted", 2], ["v4", "b", "muted", 2]], note: "Both start from version 4 and plan to write version 5." },
        { b: "A commits 005", show: ["v5"], on: ["a", "v5"], flow: [["a", "v5", "blue", 2]], note: "A creates 005.json first. B's attempt to create the same file fails: it already exists." },
        { b: "B retries as 006", show: ["v6"], on: ["b", "v6"], flow: [["b", "v6", "violet", 2]], note: "B checks what A changed. No overlap with its own work, so it commits as 006. Nothing was locked." } ] },
    p: ["What if two jobs write at once? Both read the latest version and try to write the next log file.",
        "Delta relies on one rule from storage: <b>create this file only if it doesn't exist</b>. The first writer wins the number. The second re-checks and retries. This is <b>optimistic concurrency</b>: no locks, just a check at the end."],
    fp: "If creating a name fails when it already exists, the name itself acts as a lock.",
    k: "Writers race for the next version number; losers retry." },
  { t: "When a retry isn't enough", d: "scene",
    s: { h: 260, n: {
        a: [110, 70, "Job A", "", "blue"], b: [110, 190, "Job B", "", "violet"],
        t: [380, 130, "orders table", "", "green", "db", 170, 80],
        ok: [560, 60, "Both succeed", "", "green"], x: [560, 200, "B fails", "conflict", "hot"] },
      ph: [
        { b: "Both append", flow: [["a", "t", "blue", 2], ["b", "t", "violet", 2]], show: ["ok"], note: "Appends add new files and touch nothing old, so they never clash." },
        { b: "Both update the same rows", hide: ["ok"], show: ["x"], flow: [["a", "t", "blue", 2], ["b", "t", "hot", 2]], on: ["x"], note: "A rewrote rows B also changed. B's view is stale, so B fails with a conflict error and must re-run." } ] },
    p: ["A retry is safe when the two changes don't overlap. Two appends never overlap. Two updates of the same rows do, so the second one fails with a conflict.",
        "Modern Delta tables use <b>deletion vectors</b>: an update marks old rows as deleted in a small side file instead of rewriting whole files. Combined with row-level concurrency, far fewer writes clash."],
    fp: "A conflict is real only when both changes touched the same data. Make each change touch less, and conflicts become rare.",
    k: "Appends are conflict-free. Overlapping updates make one writer retry." },
], [
  { q: "How does a reader know which Parquet files belong to a Delta table?", a: ["It lists the folder", "It replays the transaction log (from the latest checkpoint)", "It asks the driver"], c: 1, w: "Only files the log adds, and hasn't removed, are part of the table." },
  { q: "Two writers race to commit version 8. What decides the winner?", a: ["A lock server", "Whoever creates 008.json first", "The larger job"], c: 1, w: "Storage only creates the file if it doesn't exist. First one wins; the other retries." },
  { q: "Which pair of operations can run at the same time without conflict?", a: ["Two appends", "Two updates of the same rows", "A delete and an update of the same rows"], c: 0, w: "Appends add new files and don't touch what the other changed." },
]);

LESSON("merge", [
  { t: "Every version is still there", d: "scene",
    s: { h: 250, n: {
        v0: [80, 80, "v0", "create", "muted", "dot"], v1: [220, 80, "v1", "insert", "muted", "dot"], v2: [360, 80, "v2", "bad update", "hot", "dot"], v3: [500, 80, "v3", "now", "blue", "dot"],
        q: [220, 200, "VERSION AS OF 1", "read the past", "violet"], r: [430, 200, "RESTORE TO 1", "undo the bad update", "green"] },
      e: [["v0", "v1"], ["v1", "v2"], ["v2", "v3"]],
      ph: [
        { b: "Read the past", show: ["q"], on: ["v1", "q"], flow: [["v1", "q", "violet", 2]], note: "SELECT * FROM orders VERSION AS OF 1 reads the table exactly as it was." },
        { b: "Undo a mistake", show: ["r"], on: ["r"], flow: [["v1", "r", "green", 2]], note: "RESTORE writes a new commit that points back at v1's files. History stays intact." } ] },
    p: ["Delta never edits files in place. A change writes new files and a log entry that removes the old ones from the table, but the old files stay in storage.",
        "So any version the log still describes can be read again: <b>time travel</b>. <code>VACUUM</code> deletes old unused files (default: older than 7 days), and that ends history before that point."],
    fp: "If nothing is overwritten, the past is free to keep. Deleting old files is what ends it.",
    k: "Time travel = reading an older log version. VACUUM sets how far back you can go." },
  { t: "MERGE: update or insert in one step", d: "scene",
    q: ["Target has ids 1–5. Source has id 2 (changed) and id 9 (new). After MERGE ON id?", ["Only id 9 is added", "id 2 updated and id 9 inserted", "Target replaced by source"], 1, "Matched rows get updated, unmatched source rows get inserted, all in one commit."],
    s: { h: 280, n: {
        s2: [90, 90, "id 2 · new price", "", "violet"], s9: [90, 190, "id 9 · new", "", "violet"],
        m: [310, 140, "MERGE ON id", "", "hot", "dot", 70],
        u: [520, 90, "UPDATE id 2", "matched", "blue"], i: [520, 190, "INSERT id 9", "not matched", "green"] },
      ph: [
        { b: "Match on id", flow: [["s2", "m", "violet", 2], ["s9", "m", "violet", 2]], on: ["m"], note: "Each source row is looked up in the target by the key." },
        { b: "Apply", show: ["u", "i"], flow: [["m", "u", "blue", 2], ["m", "i", "green", 2]], on: ["u", "i"], note: "Found → update. Not found → insert. One atomic commit: readers never see half." } ] },
    p: ["Daily updates mix new rows with changed rows. Doing an UPDATE then an INSERT is two commits, and a reader could see the table in between.",
        "<code>MERGE INTO target USING updates ON target.id = updates.id WHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT *</code> does both in one commit. This is an <b>upsert</b>."],
    fp: "Two steps that must both happen belong in one atomic commit.",
    k: "MERGE = match on a key, then update, insert or delete, all-or-nothing." },
  { t: "Change feed: send only what changed", d: "scene",
    s: { h: 260, n: {
        t: [110, 130, "orders", "change feed on", "green", "db", 150, 80],
        c: [330, 130, "Change rows", "insert · update · delete", "violet"],
        d1: [540, 70, "search index", "", "blue"], d2: [540, 190, "warehouse copy", "", "blue"] },
      ph: [
        { b: "Without a feed", hide: ["c"], e: [["t", "d1", "full copy"], ["t", "d2", "full copy"]], flow: [["t", "d1", "muted", 5], ["t", "d2", "muted", 5]], note: "Downstream systems re-read the whole table every time." },
        { b: "With change data feed", show: ["c"], e: [["t", "c"], ["c", "d1"], ["c", "d2"]], flow: [["t", "c", "violet", 1], ["c", "d1", "violet", 1], ["c", "d2", "violet", 1]], on: ["c"], note: "Each change becomes a row marked insert, update (before and after) or delete. Consumers read only those." } ] },
    p: ["Turn on <b>change data feed</b> with the table property <code>delta.enableChangeDataFeed = true</code>. From then on Delta also records each changed row and how it changed.",
        "Other systems read just the changes since their last version instead of copying the table. This is <b>CDC</b>."],
    fp: "Sending differences is cheaper than sending copies, as long as both sides agree on where they left off.",
    k: "Change data feed turns a table into a stream of its changes." },
], [
  { q: "Why can Delta read last Tuesday's version of a table?", a: ["It backs up every night", "Old files are kept and the log still lists that version", "Time travel uses a separate database"], c: 1, w: "Nothing is overwritten. Until VACUUM deletes old files, the older version can be rebuilt from the log." },
  { q: "What does MERGE do with a source row whose key isn't in the target?", a: ["Skips it", "Inserts it (with WHEN NOT MATCHED THEN INSERT)", "Fails the whole MERGE"], c: 1, w: "Unmatched rows go to the NOT MATCHED branch, usually an insert." },
  { q: "You run VACUUM with the default retention. What do you lose?", a: ["Nothing", "Time travel to versions older than about 7 days", "The current data"], c: 1, w: "VACUUM deletes old unused files, so versions that needed them can't be rebuilt." },
]);

LESSON("layout", [
  { t: "The small-files problem", d: "bars",
    s: { unit: "s", sets: [
      { b: "1 GB as tiny files", rows: [["10,000 × 100 KB", 120, "hot"], ["10 × 100 MB", 6, "green"]], note: "Every file has a fixed cost to find and open. Thousands of tiny files multiply it. Illustrative numbers." },
      { b: "After OPTIMIZE", rows: [["10,000 × 100 KB", 0.5, "muted"], ["10 × 100 MB", 6, "green"]], note: "OPTIMIZE merged the small files into big ones (compaction). Reads open 10 files instead of 10,000." } ] },
    p: ["Streams and frequent small writes leave many tiny files. Each one costs a request to find, open and read its footer.",
        "<code>OPTIMIZE orders</code> rewrites small files into fewer large ones (<b>compaction</b>). It's a normal Delta commit, so readers keep working. On Unity Catalog managed tables, <b>predictive optimization</b> can run it for you."],
    fp: "Fixed costs add up per item. Fewer, bigger items pay the fixed cost fewer times.",
    k: "Aim for files of roughly 100 MB to 1 GB, not thousands of kilobyte-sized ones." },
  { t: "Put similar rows together", d: "scene",
    q: ["Each of 4 files contains every date of the year. Query: one day. How many files must be read?", ["1", "All 4", "None"], 1, "Every file's min/max date covers the whole year, so none can be skipped."],
    s: { h: 260, n: {
        f1: [90, 80, "file 1", "Jan–Dec", "muted", "doc"], f2: [230, 80, "file 2", "Jan–Dec", "muted", "doc"], f3: [370, 80, "file 3", "Jan–Dec", "muted", "doc"], f4: [510, 80, "file 4", "Jan–Dec", "muted", "doc"],
        g1: [90, 80, "file 1", "Jan–Mar", "blue", "doc"], g2: [230, 80, "file 2", "Apr–Jun", "blue", "doc"], g3: [370, 80, "file 3", "Jul–Sep", "blue", "doc"], g4: [510, 80, "file 4", "Oct–Dec", "blue", "doc"],
        q: [300, 220, "WHERE date = 14 Dec", "", "hot"] },
      ph: [
        { b: "Random layout", hide: ["g1", "g2", "g3", "g4"], show: ["q", "f1", "f2", "f3", "f4"], on: ["f1", "f2", "f3", "f4"], flow: [["q", "f1", "hot", 1], ["q", "f2", "hot", 1], ["q", "f3", "hot", 1], ["q", "f4", "hot", 1]], note: "Rows landed in arrival order, so every file spans all dates. All 4 are read." },
        { b: "Clustered by date", hide: ["f1", "f2", "f3", "f4"], show: ["g1", "g2", "g3", "g4"], on: ["g4"], flow: [["q", "g4", "hot", 2]], note: "Rows with close dates share files. Min/max stats now skip 3 of 4 files." } ] },
    p: ["Data skipping only helps if each file covers a <b>narrow</b> range. If rows arrive mixed, every file spans everything and nothing can be skipped.",
        "So we <b>cluster</b>: rewrite files so rows with similar values of the columns you filter on sit together."],
    fp: "Skipping works by ruling files out. A file can only be ruled out if its range is narrow.",
    k: "Cluster by the columns your queries filter on most." },
  { t: "Liquid clustering", d: "scene",
    s: { h: 270, n: {
        p: [160, 80, "Partition by date", "a folder per day", "muted"],
        z: [160, 190, "ZORDER BY", "re-run on every OPTIMIZE", "muted"],
        l: [460, 130, "CLUSTER BY (date)", "liquid clustering", "green", "box", 190, 60],
        a: [460, 240, "CLUSTER BY AUTO", "picks keys from your queries", "violet", "box", 190, 50] },
      ph: [
        { b: "Old ways", on: ["p", "z"], hide: ["l", "a"], note: "Partitions: fixed folders, many tiny files if the column has many values, and changing the key means rewriting everything. Z-order: a full re-sort you must repeat." },
        { b: "Liquid", show: ["l"], on: ["l"], e: [["p", "l", "replaced by"], ["z", "l"]], note: "Declare the keys once. New data is clustered incrementally, and ALTER TABLE … CLUSTER BY changes keys without rewriting old files." },
        { b: "Automatic", show: ["a"], on: ["a"], e: [["l", "a"]], note: "With predictive optimization, Databricks can choose the clustering keys by watching your queries." } ] },
    p: ["Databricks recommends <b>liquid clustering</b> for new tables. It replaces partitioning and <code>ZORDER</code>.",
        "<code>CREATE TABLE orders (…) CLUSTER BY (order_date)</code>. You can change the keys later, and Databricks re-clusters gradually. <code>CLUSTER BY AUTO</code> lets it pick the keys itself."],
    fp: "A layout that can change cheaply beats a perfect layout you're stuck with.",
    k: "New tables: CLUSTER BY your filter columns, or AUTO. Avoid over-partitioning." },
], [
  { q: "Why are 10,000 tiny files slower to read than 10 big ones with the same data?", a: ["Tiny files compress worse", "Each file has a fixed cost to open", "Spark can't read small files"], c: 1, w: "The per-file overhead is paid 10,000 times." },
  { q: "Data skipping on a date filter works best when…", a: ["each file covers a narrow date range", "files are as small as possible", "the table has no statistics"], c: 0, w: "Narrow ranges let min/max stats rule files out." },
  { q: "What does Databricks recommend for clustering a new table today?", a: ["Partition by every filter column", "Liquid clustering (CLUSTER BY, or AUTO)", "ZORDER after every write"], c: 1, w: "Liquid clustering replaces partitioning and ZORDER, and its keys can change later." },
]);
