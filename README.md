# Executive Order — President Simulator

A mobile-first political simulation game. Take the oath of office in one of eight real nations and govern week by week: set taxes, push bills through parliament, manage the budget, negotiate with nineteen world powers, survive crises ripped from real geopolitics — the Strait of Hormuz, Gaza, the Taiwan Strait, Ukraine — and face the voters every four years.

## Play

No build step, no dependencies. Open `index.html` in any modern browser, or serve the folder:

```bash
python3 -m http.server 8080
# then open http://localhost:8080 on your phone or browser
```

Progress saves automatically to your device (localStorage).

## How the game works

- **Tap "End Week"** to advance time. Each week the economy ticks: GDP grows or shrinks, inflation and unemployment drift, taxes collect revenue, spending (including debt interest) drains the treasury. Deficits are borrowed automatically.
- **Office** — your dashboard: approval trend, growth, inflation, unemployment, treasury, stability, reputation, military strength, and the election countdown.
- **Nation** — set income / corporate / sales tax (hikes cost approval, cuts cost revenue), watch the budget, and send bills to parliament. Bills take weeks to pass and carry yearly upkeep.
- **World** — relations with 19 powers. Hold summits, send aid, sign trade deals (permanent growth), form alliances, impose or lift sanctions, denounce rivals. Requirements and cooldowns apply.
- **News** — a wire feed that reacts to everything you do, plus decision briefs: crises with real trade-offs across approval, money, reputation, and foreign relations.
- **Legacy** — achievements, your presidential record, and a legacy score.
- **Elections** every 208 weeks, decided by approval, the economy, and stability. Lose, and the memoirs begin. Fall below 8% approval or let stability collapse, and you won't make it that far.

## Tech

Vanilla HTML/CSS/JS in four small files (`js/data.js`, `js/engine.js`, `js/ui.js`, `js/main.js`). Designed for phones (safe-area aware, thumb-reach controls) and perfectly playable on desktop.
