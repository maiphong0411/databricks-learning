# Databricks from first principles

A free, visual, interactive course. Each idea starts from a plain problem, and you watch the fix work.

- **Run locally:** `python3 -m http.server 8000` → open http://localhost:8000
- **Self-test:** `npm install && npx playwright install chromium && npm test`
- **Deploy:** push to `main`. The *Deploy to GitHub Pages* workflow tests, then publishes. One-time setup: repo **Settings → Pages → Source: GitHub Actions**.
- **Course plan:** [PLAN.md](PLAN.md) · **Goal and business:** [docs/STRATEGY.md](docs/STRATEGY.md) · **Success criteria:** [docs/SUCCESS.md](docs/SUCCESS.md) · **Reports:** [docs/reports](docs/reports)

Structure: `js/course.js` (text + quizzes), `js/diagrams.js` (animations), `js/app.js` (router), `css/style.css`.
