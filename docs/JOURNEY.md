# User journey: how we keep learners coming back

No accounts and no server: everything below lives in the learner's browser (localStorage), so it costs $0 and needs no sign-up.

## The loop

```
Arrive → first win in 60 s → small daily goal → lesson complete → review → come back tomorrow
```

| Moment | What the learner sees | Why it works |
|---|---|---|
| **Arrive** | Home: one promise, one button ("Start lesson 1"), a working animation beside it | No sign-up wall; the first screen already teaches |
| **First minute** | Step 1 slider: 14 hours shrink to minutes | An "aha" in under a minute is what makes people stay |
| **Every step** | **Predict first**: guess the result, then play with the picture (+5 points if right) | Guessing before seeing makes the answer stick (the "generation effect") |
| **New word** | Dotted underline, tap for a plain definition; full Glossary page | Removes the #1 reason beginners quit: jargon |
| **Daily goal** | "3/5 today" pill in the top bar; a toast at 5 steps | A small, reachable goal beats a big vague one |
| **Streak** | "4-day streak" pill; kept alive if you learned yesterday | Losing a streak hurts more than gaining a point pleases |
| **Lesson end** | Quiz with explanations → "Lesson complete" box with points and a button to the next lesson | Closure plus the next step, so there's no dead end |
| **Return visit** | Home shows **Continue: lesson, step**, % done, streak, points; module progress bars | Zero effort to resume |
| **Review** | **Review cards**: a step's title as a question; say the principle out loud, flip, "I knew it / Not yet" | Retrieval practice; the deck grows with what you've seen |

## Next (needs a small backend or third-party service, so not built yet)

1. **Email reminder** when a streak is about to break (opt-in form, e.g. Buttondown free plan).
2. **Shareable certificate** after the capstone: a page with name and completion date, for LinkedIn. This also markets the course.
3. **Anonymous counters** (privacy-friendly, e.g. GoatCounter) to measure finish rates per lesson: success criterion L3.
4. **Exam mode** (paid, see STRATEGY.md): timed mock exams that reuse the quiz engine.
