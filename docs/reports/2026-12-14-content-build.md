# Content build — 2026-12-14

## Done

| What | Result |
|---|---|
| Lessons | **25 of 25 live**: 98 interactive steps, 25 quizzes (75 questions) |
| Predict-first questions | 23 steps ask the learner to guess before playing |
| Glossary | 82 plain-word terms, auto-linked on first use in each step, searchable Glossary page |
| Journey | Continue button, % done, streak, 5-step daily goal, points, lesson-complete box, review cards |
| Fixes from the beginner review | Picture first on phones; quiz answers shuffled; why-2 numbers consistent; why-8 label match |
| Research | Lessons checked against current docs; 2026 names used (Lakeflow Jobs, Lakeflow Spark Declarative Pipelines, Declarative Automation Bundles, AI Search). See [SOURCES.md](../SOURCES.md) |

## How it was built

- **Scene engine** (`js/scene.js`): a step describes its picture as data (boxes, arrows, moving dots, click-through phases). 62 of the new diagrams use it; 3 needed custom code (row vs column storage, DBU calculator, meaning map for vectors).
- **One file per module** in `js/lessons/`.

## Self-review

| Check | How | Result |
|---|---|---|
| Errors | Self-test opens all 98 steps, clicks every control and phase | 0 errors |
| Layout | New automated check: no diagram element off-canvas, no overlapping boxes | 13 layout bugs found and fixed |
| Visual | Contact sheets of all 62 new diagrams at their last phase | Text overflow in round/file shapes found → shapes now size to their labels |
| Journey | Scripted learner: 5 steps, a prediction, a quiz, then home, review, glossary, phone | Works; fixed overlapping toasts and phone header |
| Text length | Word count per step | Max 95 words (target ≤ 100) |
| Page weight | All site files | 186 KB (target < 300 KB) |

## Known limits

- Numbers marked "illustrative" are teaching examples, not benchmarks.
- Progress lives in one browser; clearing it resets streaks.
- Not yet tested with real beginners (criterion L1): the next step.
