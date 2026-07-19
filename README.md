# Executive Order — President Simulator

A deep, mobile-first political simulation built with React + Vite. Take the oath in one of eight real nations, write a manifesto, appoint a cabinet, push bills through a parliament that actually votes, set taxes and department budgets, trade and negotiate with nineteen world powers, survive crises ripped from real geopolitics — Hormuz, Gaza, Taiwan, Ukraine — and face the voters every four years.

## 🚀 Deploy to Vercel (play in 2 minutes)

1. Push this repo to GitHub (already done if you're reading this there).
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import `Political-empire`.
3. Vercel auto-detects Vite. Just press **Deploy** — no settings needed.
4. Open the URL on your phone. Add to home screen for the full app feel.

Progress saves automatically to your device (localStorage).

## Run locally

```bash
npm install
npm run dev      # dev server
npm run build    # production build → dist/
```

## The game

**Onboarding** — choose your nation (real-world economy, alliances, seat share), your party (Progressive / Unity / Conservative — it changes how parliament votes on your bills), and write a **manifesto** of 3 pledges that voters will judge on election night. Then take the oath.

**Tap "End Week"** to govern. Each week: taxes collect, departments spend, debt accrues interest, GDP/inflation/unemployment drift, bills move through debate, the world reacts.

- **Office** — approval trend, economy dashboard, your seats in the legislature, live manifesto tracker, stability/reputation/military, election countdown.
- **Nation** —
  - *Budget*: fund 8 departments from 50% to 150% of baseline (health, welfare, education, defense, infrastructure, police, science, foreign service). Cuts save money and cost outcomes, week by week.
  - *Taxes*: income / corporate / sales sliders with revenue-vs-approval trade-offs.
  - *Agenda*: ~30 bills across 16 categories. Each goes to your legislature and faces a **real vote** — forecast shown, decided by your seats, approval and the bill's politics. Spend political capital ⚡ to **whip votes** or **fast-track debate**. Bills can fail. Failed bills can be reintroduced.
- **World** — 19 powers with live relations and **bilateral trade volumes** that feed your growth. Summits, aid, trade deals, defense pacts, sanctions, denouncements.
- **Media** — *News Wire* (reactive headlines + breaking ticker) and *Public Pulse* (a social feed of citizens reacting to everything you do, in the national mood).
- **You** — your **cabinet** of 8 ministers with competence & loyalty (finance affects revenue, foreign affects diplomacy; ministers brief you during crises and star in scandals — reshuffle them at will), manifesto verdicts from past elections, achievements, and your full presidential record.
- **Crises** — 28 decision briefs drawn from real geopolitics and governing life, delivered as classified Presidential Daily Briefs with cabinet advice attached.
- **Elections** every 4 years: approval + economy + stability + kept/broken pledges decide your vote share and your new seat count. Political capital ⚡ accrues while you're popular — spend it wisely.

Lose the election, get impeached, or let the republic fracture — then read your legacy score and try again.

## Tech

React 18 + Vite, no other runtime dependencies. Mobile-first (safe-area aware, thumb-reach controls), works great on desktop too.
