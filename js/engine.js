/* ════════════════════════════════════════════════════════════
   Executive Order — engine.js
   Game state, weekly simulation, economy, diplomacy, elections.
   ════════════════════════════════════════════════════════════ */

const SAVE_KEY = 'execorder_save_v1';
const TERM_WEEKS = 208;            // 4 years
const START_DATE = Date.UTC(2026, 0, 20); // inauguration

const Engine = {
  state: null,

  /* ── helpers ── */
  clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },
  rand(lo, hi) { return lo + Math.random() * (hi - lo); },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },

  countryDef(id) { return DATA.countries.find(c => c.id === id); },
  worldDef(id) { return DATA.world.find(w => w.id === id); },

  dateForWeek(week) {
    const d = new Date(START_DATE + week * 7 * 86400000);
    return d;
  },
  fmtDate(week) {
    const d = this.dateForWeek(week);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  },

  /* ── new game ── */
  newGame(countryId, leaderName) {
    const c = this.countryDef(countryId);
    const relations = {};
    DATA.world.forEach(w => {
      if (w.id === countryId) return;
      relations[w.id] = c.relations[w.id] != null ? c.relations[w.id] : 50;
    });

    this.state = {
      v: 1,
      country: countryId,
      leader: leaderName || 'The President',
      week: 0,
      term: 1,
      approval: 52,
      gdp: c.gdp,
      growth: c.growth,
      unemployment: c.unemployment,
      inflation: c.inflation,
      treasury: c.treasury,
      debt: c.debt,
      spendingBase: c.spending,     // $B/yr baseline
      military: c.military,
      stability: c.stability,
      reputation: c.reputation,
      taxes: { ...c.taxes },
      relations,
      allies: [...c.allies],
      tradeDeals: [],
      sanctions: [],
      diploCooldowns: {},           // key `${action}:${nation}` -> week available again
      policies: {},                 // id -> {status:'passing'|'active', weeksLeft}
      news: [],
      pendingDecision: null,
      firedOnce: [],                // one-shot event ids used
      eventCooldowns: {},           // event id -> week available again
      approvalHistory: [52],
      achievements: [],
      log: [],                      // legacy timeline entries
      unreadNews: 0,
      gameOver: null,               // {type, title, body}
      electionsWon: 0,
    };
    this.pushLog(`Inaugurated as ${c.title} of ${c.name}.`);
    this.pushNews('wire', `${this.state.leader} sworn in as ${c.title} of ${c.name} before cheering crowds in ${c.capital}.`, 'good');
    this.save();
    return this.state;
  },

  /* ── persistence ── */
  save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch (e) { /* storage unavailable */ }
  },
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || s.v !== 1 || !this.countryDef(s.country)) return null;
      this.state = s;
      return s;
    } catch (e) { return null; }
  },
  clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    this.state = null;
  },
  hasSave() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  },

  /* ── news & log ── */
  pushNews(source, text, tone) {
    this.state.news.unshift({ week: this.state.week, source, text, tone: tone || 'neutral' });
    if (this.state.news.length > 120) this.state.news.length = 120;
    this.state.unreadNews = Math.min(99, this.state.unreadNews + 1);
  },
  pushLog(text) {
    this.state.log.unshift({ week: this.state.week, text });
    if (this.state.log.length > 200) this.state.log.length = 200;
  },
  fillTemplate(text) {
    const c = this.countryDef(this.state.country);
    return text.replace(/\{nation\}/g, c.name).replace(/\{leader\}/g, this.state.leader);
  },

  /* ── economy math ── */
  yearlyRevenue() {
    const s = this.state;
    const t = s.taxes;
    const blend = (0.30 * t.income + 0.35 * t.corporate + 0.35 * t.sales) / 100;
    // High-tax drag on collection efficiency
    const efficiency = 1 - Math.max(0, (blend - 0.24)) * 0.8;
    return s.gdp * blend * Math.max(0.5, efficiency);
  },
  yearlySpending() {
    const s = this.state;
    let spend = s.spendingBase;
    // active policy upkeep
    Object.keys(s.policies).forEach(id => {
      const p = s.policies[id];
      const def = DATA.policies.find(d => d.id === id);
      if (def && p.status === 'active') spend += def.upkeep;
    });
    // debt interest ~3.2%/yr
    spend += s.debt * 0.032;
    return spend;
  },
  weeklyBalance() {
    return (this.yearlyRevenue() - this.yearlySpending()) / 52;
  },

  /* Spending is financed by treasury first, then borrowing —
     until markets cut you off at 160% debt/GDP. */
  creditRoom() {
    const s = this.state;
    return Math.max(0, s.gdp * 1.6 - s.debt);
  },
  canAfford(cost) {
    return this.state.treasury + this.creditRoom() >= cost;
  },
  spend(cost) {
    const s = this.state;
    s.treasury -= cost;
    if (s.treasury < 0) { s.debt += -s.treasury; s.treasury = 0; }
  },

  effectiveGrowth() {
    const s = this.state;
    const t = s.taxes;
    let g = s.growth;
    // tax drag / stimulus relative to defaults
    const def = this.countryDef(s.country).taxes;
    g -= (t.income - def.income) * 0.02 + (t.corporate - def.corporate) * 0.03 + (t.sales - def.sales) * 0.015;
    // trade deals help
    g += s.tradeDeals.length * 0.15;
    // sanctions you imposed cost a little trade
    g -= s.sanctions.length * 0.08;
    // instability drag
    if (s.stability < 45) g -= (45 - s.stability) * 0.03;
    // hot inflation drag
    if (s.inflation > 6) g -= (s.inflation - 6) * 0.05;
    return g;
  },

  /* ── apply an fx block {approval, stability, ...} ── */
  applyFx(fx) {
    if (!fx) return;
    const s = this.state;
    if (fx.approval) s.approval = this.clamp(s.approval + fx.approval, 1, 99);
    if (fx.stability) s.stability = this.clamp(s.stability + fx.stability, 0, 100);
    if (fx.reputation) s.reputation = this.clamp(s.reputation + fx.reputation, 0, 100);
    if (fx.military) s.military = this.clamp(s.military + fx.military, 0, 120);
    if (fx.growth) s.growth += fx.growth;
    if (fx.inflation) s.inflation = Math.max(-2, s.inflation + fx.inflation);
    if (fx.unemployment) s.unemployment = this.clamp(s.unemployment + fx.unemployment, 1, 45);
  },
  applyRel(rel) {
    if (!rel) return;
    const s = this.state;
    Object.keys(rel).forEach(id => {
      if (id === s.country || s.relations[id] == null) return;
      s.relations[id] = this.clamp(s.relations[id] + rel[id], 0, 100);
    });
  },

  /* ══════════ WEEKLY TICK ══════════ */
  advanceWeek() {
    const s = this.state;
    if (!s || s.gameOver || s.pendingDecision) return null;
    s.week++;
    const report = { week: s.week, items: [] };

    /* — treasury — */
    const bal = this.weeklyBalance();
    s.treasury += bal;
    if (s.treasury < 0) {           // borrow to cover
      s.debt += -s.treasury;
      s.treasury = 0;
    }

    /* — economy drift — */
    const g = this.effectiveGrowth();
    s.gdp *= 1 + g / 100 / 52;
    // growth mean-reverts gently toward country base + noise
    const base = this.countryDef(s.country).growth;
    s.growth += (base - s.growth) * 0.01 + this.rand(-0.05, 0.05);
    // inflation mean-reverts toward 2.5 (higher for fragile states), noise
    const inflTarget = s.stability > 55 ? 2.5 : 5;
    s.inflation += (inflTarget - s.inflation) * 0.012 + this.rand(-0.08, 0.08);
    s.inflation = Math.max(-2, s.inflation);
    // unemployment follows growth
    s.unemployment = this.clamp(s.unemployment + (2.2 - g) * 0.012 + this.rand(-0.05, 0.05), 1, 45);

    /* — policy pipeline — */
    Object.keys(s.policies).forEach(id => {
      const p = s.policies[id];
      const def = DATA.policies.find(d => d.id === id);
      if (!def) return;
      if (p.status === 'passing') {
        p.weeksLeft--;
        if (p.weeksLeft <= 0) {
          p.status = 'active';
          this.applyFx(def.fx);
          this.pushNews('wire', this.fillTemplate(`Parliament passes the ${def.name}; {leader} signs it into law at a packed ceremony.`), 'good');
          this.pushLog(`Enacted: ${def.name}`);
          report.items.push({ icon: def.icon, text: `${def.name} became law` });
          this.checkAchievement('reformer');
        }
      } else if (def.drift) {
        this.applyFx(def.drift);
      }
    });

    /* — approval dynamics — */
    let dA = 0;
    dA += (g - 2.0) * 0.05;                          // economy
    dA -= Math.max(0, s.inflation - 3.5) * 0.05;     // inflation pain
    dA -= Math.max(0, s.unemployment - 6) * 0.03;    // jobs pain
    dA += (s.stability - 55) * 0.005;
    dA += (50 - s.approval) * 0.02;                  // gravity toward middle
    dA -= Math.min(0.4, s.week * 0.0015);            // incumbency fatigue
    dA += this.rand(-0.5, 0.5);
    s.approval = this.clamp(s.approval + dA, 1, 99);
    s.approvalHistory.push(Math.round(s.approval * 10) / 10);
    if (s.approvalHistory.length > 260) s.approvalHistory.shift();

    /* — stability drift — */
    if (s.approval < 30) s.stability = this.clamp(s.stability - 0.25, 0, 100);
    else if (s.approval > 60) s.stability = this.clamp(s.stability + 0.08, 0, 100);

    /* — relations drift toward 50, allies stay warm — */
    Object.keys(s.relations).forEach(id => {
      const anchor = s.allies.includes(id) ? 78 : 50;
      s.relations[id] += (anchor - s.relations[id]) * 0.004;
    });

    /* — ambient news (~40% weeks) — */
    if (Math.random() < 0.4) {
      const f = this.pick(DATA.flavorNews);
      this.pushNews('wire', f.text, f.tone);
    }

    /* — decision events — */
    this.maybeFireEvent();

    /* — achievements — */
    if (s.week >= 14) this.checkAchievement('first100');
    if (s.approval >= 75) this.checkAchievement('beloved');
    if (bal > 0) this.checkAchievement('surplus');
    if (Object.values(s.relations).some(r => r >= 90)) this.checkAchievement('peacemaker');
    const emerging = ['ind', 'bra', 'tur', 'zaf'].includes(s.country);
    if (g >= (emerging ? 8 : 4)) this.checkAchievement('boom');

    /* — end states — */
    if (s.approval <= 8 || s.stability <= 5) {
      s.gameOver = {
        type: 'collapse',
        title: s.stability <= 5 ? 'The Republic Fractures' : 'Forced From Office',
        body: s.stability <= 5
          ? 'Order has broken down beyond repair. The military announces a "transitional council" and your motorcade heads for the airport. History will argue about whose fault it was.'
          : `With approval at ${Math.round(s.approval)}%, your own party turns on you. Facing certain impeachment, you resign on live television.`,
      };
      this.pushLog('Presidency ended in crisis.');
    } else if (s.week > 0 && s.week % TERM_WEEKS === 0) {
      this.runElection(report);
    }

    this.save();
    return report;
  },

  /* — election at end of term — */
  runElection(report) {
    const s = this.state;
    const econScore = this.clamp((this.effectiveGrowth() - 0) * 6 + 50 - Math.max(0, s.inflation - 3) * 4, 0, 100);
    const score = s.approval * 0.6 + econScore * 0.25 + s.stability * 0.15 + this.rand(-4, 4);
    const share = this.clamp(Math.round(score * 0.72 + 14), 18, 78); // vote share %
    if (share > 50) {
      s.term++;
      s.electionsWon++;
      this.checkAchievement('reelected');
      s.electionResult = { won: true, share, term: s.term };
      this.pushNews('wire', this.fillTemplate(`{leader} RE-ELECTED with ${share}% of the vote. "The work continues," ${s.leader} tells jubilant supporters.`), 'good');
      this.pushLog(`Won re-election with ${share}% of the vote. Term ${s.term} begins.`);
      report.items.push({ icon: '🗳', text: `Re-elected with ${share}%` });
    } else {
      s.gameOver = {
        type: 'election',
        title: 'Voted Out',
        body: `The people have spoken: ${share}% was not enough. You concede at midnight, congratulate your successor, and begin drafting the memoirs.`,
        share,
      };
      this.pushLog(`Lost the election with ${share}% of the vote.`);
    }
  },

  /* — event draw — */
  maybeFireEvent() {
    const s = this.state;
    if (s.pendingDecision || s.gameOver) return;
    if (s.week < 3) return;
    // ~30% of weeks bring a decision
    if (Math.random() > 0.30) return;
    const pool = DATA.events.filter(e => {
      if (e.minWeek && s.week < e.minWeek) return false;
      if (e.once && s.firedOnce.includes(e.id)) return false;
      if (s.eventCooldowns[e.id] && s.week < s.eventCooldowns[e.id]) return false;
      if (e.cond && !e.cond(s)) return false;
      return true;
    });
    if (!pool.length) return;
    const total = pool.reduce((a, e) => a + e.weight, 0);
    let roll = Math.random() * total;
    let chosen = pool[0];
    for (const e of pool) { roll -= e.weight; if (roll <= 0) { chosen = e; break; } }
    s.pendingDecision = chosen.id;
    if (chosen.once) s.firedOnce.push(chosen.id);
    if (chosen.cooldown) s.eventCooldowns[chosen.id] = s.week + chosen.cooldown;
  },

  resolveDecision(optionIndex) {
    const s = this.state;
    const ev = DATA.events.find(e => e.id === s.pendingDecision);
    if (!ev) { s.pendingDecision = null; return; }
    const opt = ev.options[optionIndex];
    if (!opt) return;
    this.applyFx(opt.fx);
    this.applyRel(opt.rel);
    if (opt.treasury) {
      s.treasury += opt.treasury;
      if (s.treasury < 0) { s.debt += -s.treasury; s.treasury = 0; }
    }
    this.pushNews('wire', this.fillTemplate(opt.news), 'neutral');
    this.pushLog(`${ev.title} — chose "${opt.label}"`);
    s.pendingDecision = null;
    this.save();
  },

  /* — taxes — */
  setTax(kind, value) {
    const s = this.state;
    const old = s.taxes[kind];
    value = this.clamp(Math.round(value), 0, 60);
    if (value === old) return;
    // political price of hikes, small joy for cuts
    const delta = value - old;
    s.approval = this.clamp(s.approval - delta * 0.35, 1, 99);
    s.taxes[kind] = value;
    this.save();
  },

  /* — policies — */
  startPolicy(id) {
    const s = this.state;
    const def = DATA.policies.find(d => d.id === id);
    if (!def || s.policies[id]) return { ok: false, msg: 'Already on the agenda.' };
    if (!this.canAfford(def.cost)) return { ok: false, msg: 'Markets won\'t lend any more — reduce the debt first.' };
    this.spend(def.cost);
    s.policies[id] = { status: 'passing', weeksLeft: def.weeks };
    this.pushNews('wire', this.fillTemplate(`{leader} sends the ${def.name} to parliament; floor debate expected to run ${def.weeks} weeks.`), 'neutral');
    this.pushLog(`Introduced: ${def.name}`);
    this.save();
    return { ok: true };
  },
  repealPolicy(id) {
    const s = this.state;
    const def = DATA.policies.find(d => d.id === id);
    if (!def || !s.policies[id]) return;
    const wasActive = s.policies[id].status === 'active';
    delete s.policies[id];
    if (wasActive) {
      s.approval = this.clamp(s.approval - 3, 1, 99);
      this.pushNews('wire', this.fillTemplate(`Government repeals the ${def.name}; beneficiaries cry betrayal.`), 'bad');
      this.pushLog(`Repealed: ${def.name}`);
    } else {
      this.pushNews('wire', this.fillTemplate(`${def.name} withdrawn from parliament before the vote.`), 'neutral');
    }
    this.save();
  },

  /* — diplomacy — */
  diploStatus(nationId) {
    const s = this.state;
    const r = s.relations[nationId];
    if (s.allies.includes(nationId)) return { label: 'Ally', cls: 'ally' };
    if (s.sanctions.includes(nationId)) return { label: 'Sanctioned', cls: 'hostile' };
    if (r >= 75) return { label: 'Friendly', cls: 'friendly' };
    if (r >= 55) return { label: 'Cordial', cls: 'cordial' };
    if (r >= 35) return { label: 'Tense', cls: 'tense' };
    return { label: 'Hostile', cls: 'hostile' };
  },

  doDiplomacy(actionId, nationId) {
    const s = this.state;
    const act = DATA.diploActions.find(a => a.id === actionId);
    const nation = this.worldDef(nationId);
    if (!act || !nation) return { ok: false, msg: 'Unknown action.' };
    const key = `${actionId}:${nationId}`;
    if (act.cooldown && s.diploCooldowns[key] && s.week < s.diploCooldowns[key]) {
      return { ok: false, msg: `Too soon — available in ${s.diploCooldowns[key] - s.week} wk.` };
    }
    if (act.cost && !this.canAfford(act.cost)) return { ok: false, msg: 'Markets won\'t lend any more — reduce the debt first.' };
    const rel = s.relations[nationId];

    switch (actionId) {
      case 'summit':
        this.spend(act.cost);
        s.relations[nationId] = this.clamp(rel + this.rand(4, 8), 0, 100);
        s.reputation = this.clamp(s.reputation + 0.5, 0, 100);
        this.pushNews('wire', this.fillTemplate(`{leader} hosts ${nation.name}'s leadership for a bilateral summit; joint statement cites "renewed warmth."`), 'good');
        break;
      case 'aid':
        this.spend(act.cost);
        s.relations[nationId] = this.clamp(rel + this.rand(8, 13), 0, 100);
        s.reputation = this.clamp(s.reputation + 1.5, 0, 100);
        this.pushNews('wire', this.fillTemplate(`{nation} announces $${act.cost}B development package for ${nation.name}.`), 'good');
        break;
      case 'trade':
        if (rel < act.minRel) return { ok: false, msg: `Relations too cool (need ${act.minRel}+).` };
        if (s.tradeDeals.includes(nationId)) return { ok: false, msg: 'Trade deal already in force.' };
        if (s.sanctions.includes(nationId)) return { ok: false, msg: 'Lift sanctions first.' };
        this.spend(act.cost);
        s.tradeDeals.push(nationId);
        s.relations[nationId] = this.clamp(rel + 6, 0, 100);
        this.pushNews('wire', this.fillTemplate(`{nation} and ${nation.name} sign sweeping free-trade agreement; exporters celebrate.`), 'good');
        this.pushLog(`Trade deal signed with ${nation.name}.`);
        break;
      case 'alliance':
        if (rel < act.minRel) return { ok: false, msg: `Relations too cool (need ${act.minRel}+).` };
        if (s.allies.includes(nationId)) return { ok: false, msg: 'Already a formal ally.' };
        this.spend(act.cost);
        s.allies.push(nationId);
        s.stability = this.clamp(s.stability + 3, 0, 100);
        s.reputation = this.clamp(s.reputation + 3, 0, 100);
        this.pushNews('wire', this.fillTemplate(`Historic: {nation} and ${nation.name} sign mutual defense pact.`), 'good');
        this.pushLog(`Alliance formed with ${nation.name}.`);
        this.checkAchievement('alliance');
        break;
      case 'sanction':
        if (s.sanctions.includes(nationId)) {
          // lift
          s.sanctions = s.sanctions.filter(x => x !== nationId);
          s.relations[nationId] = this.clamp(rel + 5, 0, 100);
          this.pushNews('wire', this.fillTemplate(`{nation} lifts sanctions on ${nation.name} in gesture of détente.`), 'neutral');
          this.pushLog(`Sanctions lifted on ${nation.name}.`);
          this.save();
          return { ok: true, lifted: true };
        }
        if (s.allies.includes(nationId)) return { ok: false, msg: 'You can\'t sanction a formal ally.' };
        s.sanctions.push(nationId);
        s.tradeDeals = s.tradeDeals.filter(x => x !== nationId);
        s.relations[nationId] = this.clamp(rel - 15, 0, 100);
        s.approval = this.clamp(s.approval + (rel < 40 ? 1.5 : -1.5), 1, 99);
        this.pushNews('wire', this.fillTemplate(`{nation} imposes sweeping sanctions on ${nation.name}; retaliation expected.`), 'bad');
        this.pushLog(`Sanctions imposed on ${nation.name}.`);
        break;
      case 'denounce':
        s.relations[nationId] = this.clamp(rel - 6, 0, 100);
        s.approval = this.clamp(s.approval + (rel < 40 ? 1 : -1), 1, 99);
        this.pushNews('wire', this.fillTemplate(`{leader} publicly condemns ${nation.name}'s conduct as "unacceptable on the world stage."`), 'neutral');
        break;
    }
    if (act.cooldown) s.diploCooldowns[key] = s.week + act.cooldown;
    this.save();
    return { ok: true };
  },

  /* — achievements — */
  checkAchievement(id) {
    const s = this.state;
    if (s.achievements.includes(id)) return false;
    s.achievements.push(id);
    const a = DATA.achievements.find(x => x.id === id);
    if (a) this.pushLog(`Achievement unlocked: ${a.name}`);
    return a || false;
  },

  /* — composite legacy score — */
  legacyScore() {
    const s = this.state;
    return Math.round(
      s.approval * 1.2 + s.stability * 0.8 + s.reputation * 0.8 +
      s.achievements.length * 15 + s.electionsWon * 60 +
      Object.keys(s.policies).filter(id => s.policies[id].status === 'active').length * 10 +
      s.week * 0.15
    );
  },
};
