# Beginner review — 2026-12-14

**Who I pretended to be:** someone who uses spreadsheets at work, has heard "big data" and "cloud", and has never written SQL or Python.
**What I did:** went through all 13 live steps on desktop (dark theme) and on a phone (390 px, light theme), read every line, and used every control.

## Verdict

**Lesson 1, steps 1–5: easy.** The story (one disk is slow → split the work → someone coordinates → keep data and machines apart → plain files break) flows, and each picture shows exactly the sentence next to it. The 14-hours slider and the crashing-lake button work best.

**Lesson 1, steps 6–8: too steep.** New words arrive faster than they are explained. A beginner would follow the pictures but not the text.

**Lesson 2 (Spark): assumes coding.** The pictures help, but the text uses code (`groupBy`, `.filter(...)`) and words like "core" and "key" without explaining them.

Rough ease score (1 = lost, 5 = effortless):

| Step | Ease | Main snag |
|---|---|---|
| why-1 One computer hits a wall | 5 | — |
| why-2 Split the work | 4 | Text says 100 machines, picture shows 8; crossing arrows look messy |
| why-3 Someone has to coordinate | 4 | "Task" isn't defined |
| why-4 Keep data and machines apart | 4 | "S3, ADLS, GCS" unexplained |
| why-5 Plain files break | 4 | "Warehouse" used in takeaway before it's defined; "two writers" claim not shown |
| why-6 Delta Lake log | 2 | "Parquet", "JSON", "atomic", "commit" all new at once |
| why-7 Lakehouse | 2 | "Warehouse", "ACID", "BI", "ML", "open formats" never defined |
| why-8 So what is Databricks? | 3 | 5 product names in one paragraph; first-principle box lists "coordination" but picture lists "people" |
| why-9 Quiz | 4 | Correct answer is option 1, then 2, then 3: guessable |
| spark-1 Partitions | 3 | "Core" undefined; why 100–200 MB? |
| spark-2 Lazy evaluation | 3 | Reads as code; "optimizer" undefined |
| spark-3 Shuffle | 3 | "Key" undefined; dots coloured by key, but colours not named on the left |
| spark-4 Quiz | 4 | Same answer-position pattern |

## Undefined terms (14)

task, S3/ADLS/GCS, warehouse, Parquet, JSON, atomic, commit, ACID, BI, ML, Photon, Unity Catalog, core, key.

## Phone

Works, no sideways scroll. But **the picture comes after all the text**, so on a phone this is a text course with pictures at the bottom. For a visual-first course the picture should come first.

## Fixes, in order of impact

1. **Hover glossary.** Underline each new term on first use; tap shows a one-line plain-words definition. Fixes all 14 terms without lengthening steps.
2. **Split why-6 and why-7** into two steps each: one to define the term (warehouse, ACID) with its own tiny picture, one to show the idea.
3. **Picture first on phones** (one CSS line).
4. **Plain-words line under code** in Spark steps, e.g. `.filter("country = 'VN'")` → "keep only rows from Vietnam".
5. **Shuffle quiz answers** and fix the why-2 numbers (8 machines in both text and picture) and the why-8 label mismatch.

## Process

| Step | Result |
|---|---|
| Deploy check | Site is live. GitHub publishes it straight from `main`; the test-then-deploy workflow still fails because Pages source is "Deploy from a branch". |
| Default branch | Still `claude/elegant-brahmagupta-bu5zss`. Changing it is a repo setting; I can't change settings from my session. |
| Self-test | 13/13 steps passed on PR #1. |
| Review method | 16 screenshots (13 desktop, 3 phone), word count per step, page weight. |
