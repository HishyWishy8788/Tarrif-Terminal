# Tariff Terminal

A dashboard that turns news about tariffs, fuel and jobs into an estimate of what it could cost your household. You decide what to do about each alert. Nothing is ever bought, sold or moved.

![Dashboard showing a grocery alert and how its estimate was calculated](docs/dashboard.png)

## How it works

1. The backend collects headlines and sorts them into categories, such as groceries or fuel, using keyword rules.
2. Each alert goes through a fixed formula that uses your household profile: dependents, commute and housing cost.
3. The dashboard shows a low to high range and lists the assumptions behind it.
4. You approve, delay or dismiss the alert. Every decision goes into the history.

The dollar amounts come from formulas in [`backend/impact_engine.py`](backend/impact_engine.py), not from an AI model. The optional chat advisor runs on your own machine through Ollama.

Changing your profile recalculates every open alert:

![Profile form with household details](docs/profile.png)

## Run it

You need Python 3.12 and Node 24.

```bash
# Terminal 1
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python main.py

# Terminal 2
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. It works without any API keys, using sample headlines.

Live news, sign-in and the chat advisor are optional. Their settings are described in [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example).

## Test it

```bash
cd backend && pip install -r requirements-dev.txt && pytest
cd frontend && npm test && npm run build
```

GitHub Actions runs these on every pull request, along with a check for vulnerable npm packages.

## What is real and what is sample data

| Part | Source |
| --- | --- |
| Alerts, estimates, history and profile | Calculated by the backend |
| Headlines | Live with API keys, otherwise samples |
| Market prices | Simulated from the amount of related news |
| Bank accounts, budgets, analyst comments and calendar | Sample data |

Data is kept in memory, so restarting the backend resets it. The estimates are rough planning figures, not financial advice.

## Contributors

Built by [HishyWishy8788](https://github.com/HishyWishy8788) and [MurtLK](https://github.com/MurtLK).
