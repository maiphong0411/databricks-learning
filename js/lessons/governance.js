// Module: Governance
LESSON("uc", [
  { t: "Three-level names", d: "scene",
    q: ["A table's full name is prod.sales.orders. What is \"sales\"?", ["The catalog", "The schema", "The table"], 1, "catalog.schema.table: prod is the catalog, sales the schema, orders the table."],
    s: { h: 300, n: {
        m: [320, 40, "Metastore", "one per region", "muted"],
        c1: [170, 120, "prod", "catalog", "violet"], c2: [470, 120, "dev", "catalog", "violet"],
        s1: [90, 200, "sales", "schema", "blue"], s2: [250, 200, "hr", "schema", "blue"],
        t1: [90, 265, "orders", "table", "green", "box", 110, 40] },
      e: [["m", "c1"], ["m", "c2"], ["c1", "s1"], ["c1", "s2"], ["s1", "t1"]],
      ph: [
        { b: "Catalogs", on: ["c1", "c2"], note: "Catalogs are the top containers, often per environment (prod, dev) or per business unit." },
        { b: "Schemas", on: ["s1", "s2"], note: "Schemas group related tables, views, volumes, functions and models." },
        { b: "prod.sales.orders", on: ["c1", "s1", "t1"], note: "Every object has one full name: catalog.schema.table. SELECT * FROM prod.sales.orders." } ] },
    p: ["<b>Unity Catalog</b> organises every data asset in a three-level namespace: <code>catalog.schema.table</code>.",
        "Like folders: a catalog holds schemas, a schema holds tables, views, volumes, functions and ML models."],
    fp: "Names that say where a thing lives make it findable, and give permissions a structure to follow.",
    k: "Always write the full name: catalog.schema.table." },
  { t: "One catalog, every workspace", d: "scene",
    s: { h: 260, n: {
        w1: [110, 60, "Workspace: analytics", "", "muted"], w2: [110, 140, "Workspace: data eng", "", "muted"], w3: [110, 220, "Workspace: ML", "", "muted"],
        uc: [420, 140, "Unity Catalog", "permissions · lineage · audit", "violet", "box", 220, 70] },
      e: [["w1", "uc"], ["w2", "uc"], ["w3", "uc"]],
      ph: [
        { b: "Before", hide: ["uc"], note: "Without a shared catalog, each workspace had its own tables list and its own permissions. Copies drifted." },
        { b: "With Unity Catalog", show: ["uc"], on: ["uc"], flow: [["w1", "uc", "violet", 1], ["w2", "uc", "violet", 1], ["w3", "uc", "violet", 1]], note: "All workspaces attach to one metastore: grant once, it applies everywhere." } ] },
    p: ["A company has several <b>workspaces</b> (team environments). Unity Catalog sits above them: one place to define who can access what, used by every workspace attached to it.",
        "Every query, from a notebook, a SQL warehouse or a job, goes through the same checks."],
    fp: "One source of truth for rules. Two copies of a rule will eventually disagree.",
    k: "Govern once, in Unity Catalog; workspaces just attach." },
  { t: "Managed vs external tables", d: "scene",
    s: { h: 260, n: {
        m: [160, 70, "Managed table", "UC chooses the location", "green"],
        x: [460, 70, "External table", "you give LOCATION", "blue"],
        md: [160, 200, "files deleted", "", "hot", "doc"], xd: [460, 200, "files kept", "", "green", "doc"],
        d: [320, 135, "DROP TABLE", "", "hot", "text"] },
      ph: [
        { b: "Create", on: ["m", "x"], hide: ["md", "xd", "d"], note: "Managed: Unity Catalog decides where files live and manages them (including automatic optimization). External: files stay at a path you control." },
        { b: "DROP TABLE", show: ["md", "xd", "d"], on: ["md", "xd"], e: [["m", "md"], ["x", "xd"]], note: "Dropping a managed table deletes its data files. Dropping an external table removes only its entry; the files stay." } ] },
    p: ["A <b>managed table</b> lets Unity Catalog own the files: it picks the storage location and can optimise them for you. It's the recommended default.",
        "An <b>external table</b> points at files in a path you manage (through an external location). Use it when other systems also own those files."],
    fp: "Whoever owns the files is responsible for cleaning them up.",
    k: "Default to managed tables. External when files must live outside UC's control." },
], [
  { q: "What are the three levels of a Unity Catalog name?", a: ["workspace.cluster.table", "catalog.schema.table", "database.folder.file"], c: 1, w: "catalog.schema.table, e.g. prod.sales.orders." },
  { q: "Why attach many workspaces to one metastore?", a: ["To save disk space", "So permissions and lineage are defined once and apply everywhere", "It's faster"], c: 1, w: "One place for rules, used by all." },
  { q: "You DROP a managed table. What happens to its data files?", a: ["They are deleted", "They stay", "They move to dev"], c: 0, w: "Managed means UC owns the files, so dropping deletes them." },
]);

LESSON("grants", [
  { t: "Permissions follow the path", d: "scene",
    q: ["You have SELECT on prod.sales.orders but nothing else. Can you query it?", ["Yes", "No: you also need USE CATALOG on prod and USE SCHEMA on sales", "Only on weekdays"], 1, "To reach a table you must be allowed through each level above it."],
    s: { h: 270, n: {
        u: [80, 140, "Lan", "analyst", "muted", "dot", 60],
        c: [250, 140, "prod", "USE CATALOG", "violet"],
        s: [420, 140, "sales", "USE SCHEMA", "blue"],
        t: [570, 140, "orders", "SELECT", "green", "box", 100],
        no: [330, 250, "Access denied", "", "hot"], ok: [330, 250, "Query works", "", "green"] },
      e: [["u", "c"], ["c", "s"], ["s", "t"]],
      ph: [
        { b: "SELECT only", show: ["no"], hide: ["ok"], on: ["t", "no"], note: "GRANT SELECT ON TABLE prod.sales.orders TO analysts. Still denied: Lan can't pass through prod or sales." },
        { b: "Add USE grants", show: ["ok"], hide: ["no"], on: ["c", "s", "t", "ok"], flow: [["u", "c", "green", 1], ["c", "s", "green", 1], ["s", "t", "green", 1]], note: "GRANT USE CATALOG ON CATALOG prod, GRANT USE SCHEMA ON SCHEMA prod.sales. Now every door is open." } ] },
    p: ["Permissions are granted with SQL to users or (better) groups: <code>GRANT SELECT ON TABLE prod.sales.orders TO `analysts`</code>.",
        "To read a table you need <b>SELECT</b> on it plus <b>USE CATALOG</b> and <b>USE SCHEMA</b> on its parents. Grants on a catalog or schema are inherited by everything inside it."],
    fp: "Access to a thing inside a container requires access to the container.",
    k: "Grant to groups, at the highest level that makes sense." },
  { t: "Same table, different views", d: "scene",
    s: { h: 260, n: {
        t: [110, 130, "customers", "row filter + column mask", "violet", "box", 200, 60],
        a: [470, 60, "HR admin", "lan@x.com · all regions", "green", "box", 220, 50],
        b: [470, 200, "VN analyst", "l***@x.com · VN rows only", "blue", "box", 220, 50] },
      e: [["t", "a"], ["t", "b"]],
      ph: [
        { b: "Admin", on: ["a"], flow: [["t", "a", "green", 2]], note: "Admins see real emails and every row." },
        { b: "Analyst", on: ["b"], flow: [["t", "b", "blue", 2]], note: "The same query returns masked emails and only Vietnam's rows. No copies of the table needed." } ] },
    p: ["Sometimes access is finer than \"whole table\". A <b>row filter</b> hides rows a user shouldn't see; a <b>column mask</b> replaces sensitive values (like emails) for users who shouldn't see them.",
        "Both are SQL functions attached to the table, so every query, from any tool, gets them."],
    fp: "Enforce the rule where the data is, not in each tool that reads it.",
    k: "One table, rules per viewer, no copies." },
  { t: "Lineage and audit", d: "scene",
    s: { h: 285, n: {
        a: [80, 80, "raw.orders", "", "yellow"], b: [80, 190, "raw.users", "", "yellow"],
        s: [290, 135, "silver.orders_clean", "", "muted"],
        g: [500, 135, "gold.revenue", "", "hot"],
        au: [500, 240, "system.access.audit", "who did what, when", "violet"] },
      e: [["a", "s"], ["b", "s"], ["s", "g"]],
      ph: [
        { b: "Lineage", on: ["a", "b", "s", "g"], flow: [["a", "s", "yellow", 1], ["b", "s", "yellow", 1], ["s", "g", "hot", 1]], note: "Unity Catalog records lineage automatically: which tables and columns fed gold.revenue." },
        { b: "Audit", show: ["au"], on: ["au"], e: [["g", "au"]], note: "Every access is logged. Query system tables like system.access.audit to answer \"who read this table last week?\"" } ] },
    p: ["Unity Catalog captures <b>lineage</b> automatically from the queries that run: down to which column came from which. If a source breaks, you can see everything downstream.",
        "It also logs access to <b>system tables</b> (e.g. <code>system.access.audit</code>) that you query with SQL."],
    fp: "You can't fix or trust what you can't trace. Record it automatically, or it won't be recorded.",
    k: "Lineage answers \"where did this come from?\" Audit answers \"who touched it?\"" },
], [
  { q: "Minimum grants to read prod.sales.orders?", a: ["SELECT only", "USE CATALOG prod, USE SCHEMA prod.sales, SELECT on the table", "ALL PRIVILEGES"], c: 1, w: "You must be able to pass through each parent level." },
  { q: "You want analysts to see masked emails, admins real ones. Best approach?", a: ["Two copies of the table", "A column mask on the table", "Tell analysts not to look"], c: 1, w: "One table; the mask applies per viewer for every query." },
  { q: "Where can you query who accessed a table?", a: ["System tables such as system.access.audit", "The cluster logs only", "Nowhere"], c: 0, w: "Audit events are exposed as system tables." },
]);

LESSON("volumes", [
  { t: "Not everything is a table", d: "scene",
    s: { h: 275, n: {
        f1: [80, 60, "sales.csv", "", "muted", "doc"], f2: [80, 150, "photo.jpg", "", "muted", "doc"], f3: [80, 235, "contract.pdf", "", "muted", "doc", 54, 50],
        v: [330, 145, "Volume", "/Volumes/prod/sales/raw", "violet", "box", 230, 64],
        t: [540, 145, "same grants as tables", "", "green", "text"] },
      ph: [
        { b: "Files", on: ["f1", "f2", "f3"], note: "CSVs to ingest, images for ML, PDFs for search: these are files, not tables." },
        { b: "In a volume", on: ["v"], flow: [["f1", "v", "violet", 1], ["f2", "v", "violet", 1], ["f3", "v", "violet", 1]], note: "A volume is a governed folder inside a schema. Path: /Volumes/catalog/schema/volume/file." } ] },
    p: ["Tables hold rows. But pipelines also need raw files: CSV drops, images, PDFs. A <b>volume</b> is a folder of files that lives in a schema, next to tables, with the same permissions.",
        "Use paths like <code>/Volumes/prod/sales/raw/sales.csv</code> from notebooks, SQL (<code>read_files</code>) or Auto Loader."],
    fp: "Files need the same protection as tables. Put them under the same rules.",
    k: "Files → volumes. Rows → tables. Both in catalog.schema." },
  { t: "Reaching your own buckets safely", d: "scene",
    q: ["Who should be allowed to create new external locations?", ["Everyone", "A small admin group", "Nobody ever"], 1, "An external location opens a storage path to the platform, so creating them should be tightly controlled."],
    s: { h: 260, n: {
        sc: [120, 70, "Storage credential", "a cloud identity", "violet"],
        p: [120, 200, "s3://acme-raw/", "a cloud path", "muted"],
        el: [380, 135, "External location", "credential + path", "blue", "box", 190, 60],
        x: [545, 70, "external tables", "", "green", "box", 120], y: [545, 200, "external volumes", "", "green", "box", 120] },
      e: [["sc", "el"], ["p", "el"]],
      ph: [
        { b: "Pair them", on: ["el"], flow: [["sc", "el", "violet", 1], ["p", "el", "muted", 1]], note: "A storage credential holds cloud access (e.g. an IAM role). An external location says: this credential may be used for this path." },
        { b: "Use them", show: ["x", "y"], e: [["el", "x"], ["el", "y"]], flow: [["el", "x", "green", 1], ["el", "y", "green", 1]], note: "External tables and volumes must sit under an external location, so all access is governed by Unity Catalog grants." } ] },
    p: ["Your data may already sit in your own cloud buckets. A <b>storage credential</b> wraps a cloud identity; an <b>external location</b> pairs it with a path.",
        "Users never see cloud keys. They get grants on the external location (or the tables and volumes under it), and Unity Catalog checks every access."],
    fp: "Hand out permission to a path, never the key to the whole bucket.",
    k: "Credential + path = external location. Keep creating them to admins." },
], [
  { q: "Where do you put PDFs that a pipeline needs to read?", a: ["In a volume", "In a column of strings", "On the driver's disk"], c: 0, w: "Volumes are governed folders for non-tabular files." },
  { q: "What is an external location?", a: ["A second workspace", "A storage credential paired with a cloud path", "A backup"], c: 1, w: "It authorises access to that path through Unity Catalog." },
  { q: "Path format of a file in a volume?", a: ["/Volumes/catalog/schema/volume/file", "dbfs:/tmp/file", "C:\\data\\file"], c: 0, w: "Volumes live inside catalog.schema." },
]);
