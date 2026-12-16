# Databricks from first principles

A free, visual, interactive course. Each idea starts from a plain problem, and you watch the fix work.

- **Run locally:** `python3 -m http.server 8000` → open http://localhost:8000
- **Self-test:** `npm install && npx playwright install chromium && npm test`
- **Practice labs:** one Databricks notebook per module in [labs/](labs). Test them on local Spark + Delta: `pip install -r tests/requirements-labs.txt && python tests/labs.py` (needs Java 17+)
- **Deploy:** push to `main`. The *Deploy to GitHub Pages* workflow tests, then publishes. One-time setup: repo **Settings → Pages → Source: GitHub Actions**.
- **Course plan:** [PLAN.md](PLAN.md) · **Goal and business:** [docs/STRATEGY.md](docs/STRATEGY.md) · **Success criteria:** [docs/SUCCESS.md](docs/SUCCESS.md) · **User journey:** [docs/JOURNEY.md](docs/JOURNEY.md) · **Sources:** [docs/SOURCES.md](docs/SOURCES.md) · **Reports:** [docs/reports](docs/reports)

Structure: `js/course.js` (course map), `js/lessons/` (one file per module), `js/scene.js` (data-driven diagrams), `js/diagrams.js` (custom interactive diagrams), `js/glossary.js`, `js/app.js` (router + progress), `css/style.css`.
