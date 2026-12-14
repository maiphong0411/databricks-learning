# Goal and business plan

## Goal

**Become the easiest way to understand Databricks: a beginner gets it from pictures in a weekend, then pays us to pass the exam and get hired.**

In 6 months:
1. All 25 lessons live, free, beginner-tested (see [SUCCESS.md](SUCCESS.md)).
2. 5,000 learners a month.
3. First paid product earning $1,000 a month.

## First principles: why would anyone pay?

People don't pay for *information*: Databricks' own docs and YouTube are free. They pay for an **outcome they can't get cheaply alone**:

| Outcome | Who wants it | Will they pay? |
|---|---|---|
| Pass a Databricks certification | Data engineers/analysts changing jobs | **Yes**: the exam itself costs about $200, so failing is expensive |
| Get a team productive on Databricks fast | Companies moving to Databricks | **Yes, most**: a week of an engineer's time costs far more than a course |
| "Finally understand it" | Curious beginners | Rarely: this is what the free course is for |

So: **free lessons attract people; exam prep and team training make money.**

## What we sell

| Product | What's inside | Price (to test) |
|---|---|---|
| **Free course** | All 25 visual lessons | $0: the funnel |
| **Exam Pro** | Mock exams in the real format, an animated explanation for every answer, a weak-topic map, a 2-week study plan | $29–49 one-time |
| **Team** | Exam Pro for every seat, progress dashboard for the manager, custom examples from the company's own domain | $15–25 per seat per month, or a fixed onboarding package |
| **Later** | Hands-on labs on Databricks Free Edition with graded projects; local-language editions (e.g. Vietnamese) | — |

## How we reach buyers (cost $0 to start)

1. **The animations are the ads.** Each lesson's signature animation becomes a 20–40 second clip for LinkedIn, X and TikTok. Every clip links to its lesson.
2. **SEO.** One page per question people search: "what is a shuffle in Spark", "Delta Lake vs data lake".
3. **Communities.** Answer questions on Reddit (r/databricks, r/dataengineering) and Stack Overflow with a link to the matching step.
4. **Teams.** After 3 months, contact data leads at companies hiring for Databricks roles; offer a free pilot for one team.

## Validate before building (next 4 weeks)

Don't build Exam Pro until people prove they want it:

| Week | Do | Pass mark |
|---|---|---|
| 1 | Add "Get notified about the exam pack" (email form, e.g. Tally or Buttondown, both have free plans) to every quiz page | Form live |
| 2–3 | Post 6 animation clips | 1,000 site visits |
| 4 | Offer early-bird pre-orders at $19 (Lemon Squeezy or Gumroad, no backend needed) | **10 pre-orders → build it. Fewer → change the offer, not the product.** |

## Constraints we must respect

- **Paid content can't live in this repo.** It's public, and GitHub Pages serves everything. Paid parts must be delivered by the payment platform or a separate private site.
- **Trademark.** "Databricks" is Databricks' trademark. Every page needs a footer like *"Independent course, not affiliated with or endorsed by Databricks."* For a paid product, also consider a brand of our own (e.g. "Lakehouse in Pictures") with Databricks as the subject, not the name.
- **Exam content must be original.** Write mock questions from the public exam guide; never copy real exam questions (it breaks the exam terms and gets certificates revoked).
- **Stay current.** Databricks ships fast. Each daily check also flags lessons whose product names or features have changed.

## Risks

| Risk | Mitigation |
|---|---|
| Free official training is good enough | Compete on clarity (pictures) and exam pass rate, not volume |
| Few people pay | Pre-order test in week 4 before building |
| Content goes stale | Monthly content review; keep lessons on first principles, which change slowly |
