# Databricks from first principles — course plan

**Goal:** anyone can understand Databricks by *watching it work*. Every lesson starts from a plain problem, derives the fix from first principles, and shows it as an interactive animation.

## How every lesson is built

Each lesson = 4–9 **steps**. Each step has exactly:

| Part | Purpose |
|---|---|
| Title | The problem or idea, in plain words |
| 1–2 short paragraphs | What's happening |
| **First principle** box | The one rule everything follows from |
| **Diagram** (right side) | Animated + interactive: sliders, buttons, replay |
| Takeaway | One line to remember |

Last step of each lesson is a 3-question quiz with explanations.
URLs are `#<lesson>-<step>` (e.g. `#why-3`), so every step can be linked.

## Curriculum (25 lessons, 7 modules)

Status: all 25 lessons live, 98 interactive steps. "Signature animation" = the one picture that carries the lesson.

### 1. Foundations
| | Lesson | Signature animation |
|---|---|---|
| ✅ | Why Databricks exists (9 steps) | Machines slider shrinks a 14-hour read to minutes; Delta log time-travel |
| ✅ | Spark in pictures (4 steps) | Partitions vs cores lanes; lazy plan building; shuffle dots crossing the network |

### 2. Lakehouse storage
| | Lesson | Signature animation |
|---|---|---|
| ✅ | Rows vs columns: Parquet | Same table laid out row-wise vs column-wise; a query lights up only the bytes it reads |
| ✅ | Delta log: commits and conflicts | Two writers race to write `005.json`; one wins, one retries (optimistic concurrency) |
| ✅ | Time travel, MERGE and change feeds | MERGE as a matcher: source rows slide onto target rows → update / insert / delete |
| ✅ | File layout: OPTIMIZE and liquid clustering | 1,000 tiny files compact into 10; data skipping greys out files via min/max stats |

### 3. Compute
| | Lesson | Signature animation |
|---|---|---|
| ✅ | Clusters and autoscaling | Queue of tasks grows → nodes added; queue drains → nodes removed |
| ✅ | Photon and SQL warehouses | Row-at-a-time vs vectorized: one item vs a whole column batch per CPU tick |
| ✅ | Serverless compute | Cold-start timeline: classic cluster (minutes) vs warm pool (seconds) |
| ✅ | The cost model: DBUs | Cost calculator: node type × count × hours × DBU rate |

### 4. Data engineering
| | Lesson | Signature animation |
|---|---|---|
| ✅ | Medallion: bronze, silver, gold | Messy rows flow through three tanks, getting cleaner and fewer |
| ✅ | Auto Loader | New files drop into a bucket; a checkpoint marks which were already read |
| ✅ | Structured Streaming | A stream as a table that keeps growing; micro-batches tick along a timeline |
| ✅ | Lakeflow Declarative Pipelines (formerly DLT) | You draw the DAG's tables; the engine fills in order, retries and data-quality checks |
| ✅ | Lakeflow Jobs (formerly Workflows) | Task graph with dependencies; one fails → retry → downstream waits |

### 5. Governance
| | Lesson | Signature animation |
|---|---|---|
| ✅ | Unity Catalog: catalog.schema.table | Zoom: metastore → catalog → schema → table, like folders |
| ✅ | Permissions, lineage and audit | A GRANT flows down the tree; lineage graph lights up upstream of a column |
| ✅ | Volumes and external locations | Files vs tables; which path goes through which credential |

### 6. Analytics and AI
| | Lesson | Signature animation |
|---|---|---|
| ✅ | Databricks SQL and dashboards | A query result cache hit vs miss; dashboard tiles refreshing |
| ✅ | MLflow | Experiment runs as dots on a chart; best one promoted to the registry |
| ✅ | Vector search (AI Search) and RAG | Text → vectors in 2D; a question lands near its nearest neighbours |
| ✅ | Model serving | Requests hit an endpoint; replicas scale with traffic |

### 7. Production
| | Lesson | Signature animation |
|---|---|---|
| ✅ | CI/CD with Declarative Automation Bundles (formerly Asset Bundles) | One YAML deployed to dev → staging → prod |
| ✅ | Tuning: skew, spill and AQE | One giant partition holds up the stage; AQE splits it |
| ✅ | Capstone | Build a mini lakehouse end to end, ticking off every lesson's idea |

## Build roadmap

| Phase | Delivers |
|---|---|
| 1 (done) | Site shell, router, design, 2 lessons / 13 steps, daily self-test, Pages deploy |
| 2 (done) | All 25 lessons, scene engine, glossary, predict-first, streaks/goals/review cards, layout self-test |
| 2.5 (done) | 7 hands-on labs (one per module) for Databricks Free Edition, tested daily on Spark + Delta |
| 3 | Beginner testing with 5 real people per module (criterion L1), fix what confuses them |
| 4 | Exam Pro validation (see docs/STRATEGY.md) |

Content was checked against current docs; see [docs/SOURCES.md](docs/SOURCES.md).

## Engineering

- Plain HTML/CSS/JS, no build step → GitHub Pages hosts it free.
- `js/course.js` = course map + lessons 1–2. `js/lessons/*.js` = one file per module; each calls `LESSON(id, steps, quiz)`.
- `js/scene.js` = data-driven diagrams (boxes, arrows, moving dots, click-through phases) and bar charts, so a new step needs no drawing code.
- `js/diagrams.js` = hand-built interactive diagrams (sliders, calculators). `js/glossary.js` = plain-word definitions, auto-linked on first use.
- `labs/` = one Databricks source notebook per module (Free Edition, serverless). Cells that need Unity Catalog are marked `LAB: databricks-only`; `tests/labs.py` runs the rest on Spark + Delta Lake every day.
- `tests/smoke.js` = opens every step in Chromium, clicks every control and phase, checks no diagram element is off-canvas or overlapping, checks phone width; fails on any console error. Runs daily via `.github/workflows/self-test.yml` and blocks deploys.

## Ideas backlog

1. **"Predict, then play"**: before an animation runs, the learner guesses the result (e.g. "how long with 50 machines?"). Guessing first makes the answer stick.
2. **Live SQL in the browser**: run real SQL on a toy Delta-like table using DuckDB-WASM, so learners type queries without a Databricks account.
3. **Cost-of-mistakes mode**: each lesson ends with "the expensive bug" (e.g. a `collect()` that crashes the driver) shown as an animation.
4. **Exam track**: map lessons to the Databricks Data Engineer Associate exam topics and add a mock exam.
5. **Vietnamese translation toggle**: all text lives in `course.js`, so a second language is one more data file.
6. **Spaced-repetition flashcards** built from each step's first-principle line.
