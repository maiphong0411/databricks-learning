# Success criteria

The project succeeds when **a beginner with no data background can explain what Databricks is and why each part exists, after learning only from pictures and short text, at zero hosting cost.**

Business goals are in [STRATEGY.md](STRATEGY.md). Each criterion has a target and a way to check it. "Now" is the measurement on 2026-12-14.

## 1. Learners understand (the goal)

| # | Criterion | Target | How we check | Now |
|---|---|---|---|---|
| L1 | Quiz score on first try | ≥ 2 of 3 right in every lesson quiz, for 80% of testers | 5 beginner testers per module | Not measured yet |
| L2 | Explain it back | After lesson 1, a tester can say in 3 sentences why Databricks exists | Ask the tester after they finish | Not measured yet |
| L3 | Finish rate | ≥ 60% of people who start a lesson finish it | Needs a lightweight counter (see backlog) | Not measured yet |

## 2. Content is beginner-friendly

| # | Criterion | Target | How we check | Now |
|---|---|---|---|---|
| C1 | No undefined jargon | Every new term is explained the first time it appears | Beginner review checklist | **Pass**: 82-term glossary, auto-linked on first use in every step |
| C2 | Short steps | ≤ 100 words of text per step | Word-count script | **Pass**: max 95 across 98 steps |
| C3 | Picture-first | Every step has one interactive or animated picture, visible without scrolling on a phone | Screenshots at 390 px | **Pass**: picture first on phones |
| C4 | One idea per step | One first principle, one takeaway per step | Review | **Pass** |
| C5 | Fair quizzes | Correct answers in varied positions, each with an explanation | Review | **Pass**: answers shuffled per question |
| C6 | Learn by doing | Every module has a hands-on lab that runs on Databricks Free Edition and ends in a self-check | `tests/labs.py` runs every lab on Spark + Delta daily | **Pass** locally: 7 of 7 labs. Cells needing Unity Catalog (14) are not yet run on a real workspace |

## 3. Site works for everyone

| # | Criterion | Target | How we check | Now |
|---|---|---|---|---|
| E1 | No errors | 0 console errors, every control works | Daily self-test | **Pass**: 98/98 steps, plus diagram layout checks |
| E2 | Daily test stays green | ≥ 95% of days green; a red day is fixed within 1 day | Self-test workflow history | Waiting for the first scheduled run (none yet as of 15 Dec) |
| E3 | Small and fast | Total page weight < 300 KB | `du` on site files | **Pass**: 186 KB for all 25 lessons |
| E4 | Phone friendly | No sideways scroll at 360 px | Self-test | **Pass** |
| E5 | Accessible | Keyboard navigation, focus visible, motion off when reduced-motion is set | Review | **Pass** (arrow keys, focus rings, reduced-motion) |
| E6 | Safe deploys | `main` deploys only after the self-test passes | Pages source = GitHub Actions | **Pass**: 15 Dec deploy ran test → deploy |

## 4. Delivery

| # | Criterion | Target | Now |
|---|---|---|---|
| D1 | Pace | 1 lesson per working day → 25 lessons in ~5 weeks | **Pass**: 25 of 25 live |
| D2 | Cost | $0 per month (GitHub Pages + Actions on a public repo) | **Pass**: $0 |
| D3 | Review | Every change goes through a PR you review | **Pass** |

## 5. Business

| # | Criterion | Target | How we check | Now |
|---|---|---|---|---|
| B1 | Demand | 10 early-bird pre-orders within 4 weeks of opening them | Payment platform | Not started |
| B2 | Reach | 5,000 learners a month by month 6 | Privacy-friendly visit counter | Not measured yet |
| B3 | Revenue | $1,000 a month by month 6 | Payment platform | $0 |
| B4 | Trademark safe | "Not affiliated with Databricks" notice on every page | Review | **Pass**: in the footer |
