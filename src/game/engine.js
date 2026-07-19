/* ════════════════════════════════════════════════════════════
   Executive Order — engine (v2)
   State, weekly simulation, parliament, cabinet, budget,
   trade, manifesto pledges, elections, public pulse.
   ════════════════════════════════════════════════════════════ */
import { COUNTRIES, WORLD } from './data/countries.js';
import { POLICIES } from './data/policies.js';
import { EVENTS } from './data/events.js';
import {
  PARTIES, PLEDGES, DEPARTMENTS, PORTFOLIOS, MINISTER_NAMES,
  ADVICE, PULSE, PULSE_HANDLES, DIPLO_ACTIONS, ACHIEVEMENTS, FLAVOR_NEWS,
} from './data/misc.js';

const SAVE_KEY = 'execorder_save_v2';
export const TERM_WEEKS = 208; // 4 years
const START_DATE = Date.UTC(2026, 0, 20);

export const Engine = {
  state: null,

  clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },
  rand(lo, hi) { return lo + Math.random() * (hi - lo); },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },

  countryDef(id) { return COUNTRIES.find(c => c.id === id); },
  worldDef(id) { return WORLD.find(w => w.id === id); },
  policyDef(id) { return POLICIES.find(p => p.id === id); },
  partyDef(id) { return PARTIES.find(p => p.id === id); },

  fmtDate(week) {
    const d = new Date(START_DATE + week * 7 * 86400000);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  },

  /* ══════════ NEW GAME ══════════ */
  newGame({ countryId, leaderName, partyId, pledgeIds }) {
    const c = this.countryDef(countryId);
    const relations = {};
    WORLD.forEach(w => {
      if (w.id === countryId) return;
      relations[w.id] = c.relations[w.id] != null ? c.relations[w.id] : 50;
    });
    const budget = {};
    DEPARTMENTS.forEach(d => { budget[d.id] = 100; });

    const usedNames = [];
    const ministers = PORTFOLIOS.map(p => {
      let name;
      do { name = this.pick(MINISTER_NAMES); } while (usedNames.includes(name));
      usedNames.push(name);
      return {
        portfolio: p.id, role: p.role, icon: p.icon, name,
        competence: Math.round(this.rand(4, 9)),
        loyalty: Math.round(this.rand(4, 9)),
      };
    });

    this.state = {
      v: 2,
      country: countryId,
      leader: leaderName || 'Alex Carter',
      party: partyId || 'center',
      pledges: pledgeIds || [],
      week: 0, term: 1,
      approval: 52, pc: 30,
      seats: c.seats,
      gdp: c.gdp, growth: c.growth, unemployment: c.unemployment, inflation: c.inflation,
      treasury: c.treasury, debt: c.debt, spendingBase: c.spending,
      military: c.military, stability: c.stability, reputation: c.reputation,
      startDebtRatio: c.debt / c.gdp, startMilitary: c.military,
      taxes: { ...c.taxes },
      budget,
      ministers,
      relations,
      allies: [...c.allies],
      tradeDeals: [], sanctions: [],
      diploCooldowns: {},
      policies: {},            // id -> {status:'passing'|'active', weeksLeft, whipped, fastTracked}
      voteRecords: {},         // id -> {yes, no, passed, week, whipped}
      billsPassed: 0,
      news: [], pulse: [],
      pendingDecision: null, pendingAdvice: null, pendingMinisterName: null,
      firedOnce: [], eventCooldowns: {},
      approvalHistory: [52],
      achievements: [], log: [],
      unreadNews: 0,
      gameOver: null, electionResult: null, electionsWon: 0,
      pledgeHistory: [],       // per-election {kept:[], broken:[]}
    };
    const party = this.partyDef(this.state.party);
    this.pushLog(`Inaugurated as ${c.title} of ${c.name} for the ${party.name}.`);
    this.pushNews(`${this.state.leader} sworn in as ${c.title} of ${c.name} before cheering crowds in ${c.capital}. The ${party.name} holds ${c.seats}% of ${c.legislature}.`, 'good');
    this.pushPulse('love');
    this.save();
    return this.state;
  },

  /* ══════════ PERSISTENCE ══════════ */
  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch (e) { /* unavailable */ } },
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || s.v !== 2 || !this.countryDef(s.country)) return null;
      this.state = s;
      return s;
    } catch (e) { return null; }
  },
  clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} this.state = null; },
  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } },

  /* ══════════ FEEDS ══════════ */
  pushNews(text, tone) {
    this.state.news.unshift({ week: this.state.week, text, tone: tone || 'neutral' });
    if (this.state.news.length > 150) this.state.news.length = 150;
    this.state.unreadNews = Math.min(99, this.state.unreadNews + 1);
  },
  pushLog(text) {
    this.state.log.unshift({ week: this.state.week, text });
    if (this.state.log.length > 250) this.state.log.length = 250;
  },
  pushPulse(sentiment) {
    const s = this.state;
    const [name, handle] = this.pick(PULSE_HANDLES);
    const text = this.fill(this.pick(PULSE[sentiment]));
    s.pulse.unshift({
      week: s.week, name, handle, text, sentiment,
      likes: Math.round(this.rand(3, 40) * (sentiment === 'love' || sentiment === 'angry' ? 40 : 8)),
    });
    if (s.pulse.length > 80) s.pulse.length = 80;
  },
  moodPulse() {
    const a = this.state.approval;
    const roll = this.rand(0, 100);
    if (a >= 65) return roll < 55 ? 'love' : roll < 80 ? 'like' : 'neutral';
    if (a >= 50) return roll < 30 ? 'like' : roll < 65 ? 'neutral' : 'angry';
    if (a >= 32) return roll < 20 ? 'neutral' : roll < 70 ? 'angry' : 'despair';
    return roll < 55 ? 'angry' : 'despair';
  },
  fill(text) {
    const c = this.countryDef(this.state.country);
    return text
      .replace(/\{nation\}/g, c.name)
      .replace(/\{leader\}/g, this.state.leader)
      .replace(/\{title\}/g, c.title)
      .replace(/\{minister\}/g, this.state.pendingMinisterName || 'the minister');
  },

  /* ══════════ ECONOMY ══════════ */
  yearlyRevenue() {
    const s = this.state;
    const t = s.taxes;
    const blend = (0.30 * t.income + 0.35 * t.corporate + 0.35 * t.sales) / 100;
    const efficiency = 1 - Math.max(0, blend - 0.24) * 0.8;
    const finance = s.ministers.find(m => m.portfolio === 'finance');
    const ministerBonus = finance ? 1 + (finance.competence - 6) * 0.006 : 1;
    return s.gdp * blend * Math.max(0.5, efficiency) * ministerBonus;
  },
  budgetMultiplier() {
    const s = this.state;
    let m = 0.08; // fixed administration
    DEPARTMENTS.forEach(d => { m += d.share * (s.budget[d.id] || 100) / 100; });
    return m;
  },
  yearlySpending() {
    const s = this.state;
    let spend = s.spendingBase * this.budgetMultiplier();
    Object.keys(s.policies).forEach(id => {
      const p = s.policies[id];
      const def = this.policyDef(id);
      if (def && p.status === 'active') spend += def.upkeep;
    });
    spend += s.debt * 0.032; // interest
    return spend;
  },
  weeklyBalance() { return (this.yearlyRevenue() - this.yearlySpending()) / 52; },

  creditRoom() { return Math.max(0, this.state.gdp * 1.6 - this.state.debt); },
  canAfford(cost) { return this.state.treasury + this.creditRoom() >= cost; },
  spend(cost) {
    const s = this.state;
    s.treasury -= cost;
    if (s.treasury < 0) { s.debt += -s.treasury; s.treasury = 0; }
  },

  /* ── trade ── */
  tradeVolume(nationId) {
    const s = this.state;
    const w = this.worldDef(nationId);
    if (!w || nationId === s.country) return 0;
    if (s.sanctions.includes(nationId)) return 0;
    const rel = s.relations[nationId] ?? 50;
    let v = w.trade * Math.pow(rel / 50, 1.2);
    if (s.tradeDeals.includes(nationId)) v *= 1.6;
    if (s.allies.includes(nationId)) v *= 1.15;
    return v;
  },
  totalTrade() {
    return WORLD.reduce((sum, w) => sum + (w.id === this.state.country ? 0 : this.tradeVolume(w.id)), 0);
  },

  effectiveGrowth() {
    const s = this.state;
    const t = s.taxes;
    const def = this.countryDef(s.country).taxes;
    let g = s.growth;
    g -= (t.income - def.income) * 0.02 + (t.corporate - def.corporate) * 0.03 + (t.sales - def.sales) * 0.015;
    g += (this.totalTrade() / s.gdp) * 1.5;          // openness dividend
    g += s.tradeDeals.length * 0.06;
    if (s.stability < 45) g -= (45 - s.stability) * 0.03;
    if (s.inflation > 6) g -= (s.inflation - 6) * 0.05;
    return g;
  },

  /* ══════════ FX ══════════ */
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

    /* treasury */
    const bal = this.weeklyBalance();
    s.treasury += bal;
    if (s.treasury < 0) { s.debt += -s.treasury; s.treasury = 0; }

    /* political capital: popularity is currency */
    s.pc = this.clamp(s.pc + (s.approval - 45) * 0.02 + 0.25, 0, 100);

    /* economy drift */
    const g = this.effectiveGrowth();
    s.gdp *= 1 + g / 100 / 52;
    const base = this.countryDef(s.country).growth;
    s.growth += (base - s.growth) * 0.01 + this.rand(-0.05, 0.05);
    const inflTarget = s.stability > 55 ? 2.5 : 5;
    s.inflation = Math.max(-2, s.inflation + (inflTarget - s.inflation) * 0.012 + this.rand(-0.08, 0.08));
    s.unemployment = this.clamp(s.unemployment + (2.2 - g) * 0.012 + this.rand(-0.05, 0.05), 1, 45);

    /* department funding drifts */
    DEPARTMENTS.forEach(d => {
      const dev = ((s.budget[d.id] || 100) - 100) / 10;
      if (dev === 0) return;
      Object.entries(d.drift).forEach(([k, per10]) => {
        this.applyFx({ [k]: per10 * dev });
      });
      if ((s.budget[d.id] || 100) < 70) s.stability = this.clamp(s.stability - 0.05, 0, 100);
    });

    /* parliament pipeline */
    Object.keys(s.policies).forEach(id => {
      const p = s.policies[id];
      if (p.status !== 'passing') {
        const def = this.policyDef(id);
        if (def?.drift) this.applyFx(def.drift);
        return;
      }
      p.weeksLeft--;
      if (p.weeksLeft <= 0) this.holdVote(id, report);
    });

    /* approval dynamics */
    let dA = 0;
    dA += (g - 2.0) * 0.05;
    dA -= Math.max(0, s.inflation - 3.5) * 0.05;
    dA -= Math.max(0, s.unemployment - 6) * 0.03;
    dA += (s.stability - 55) * 0.005;
    dA += (50 - s.approval) * 0.02;
    dA -= Math.min(0.4, s.week * 0.0015); // incumbency fatigue
    dA += this.rand(-0.5, 0.5);
    s.approval = this.clamp(s.approval + dA, 1, 99);
    s.approvalHistory.push(Math.round(s.approval * 10) / 10);
    if (s.approvalHistory.length > 260) s.approvalHistory.shift();

    if (s.approval < 30) s.stability = this.clamp(s.stability - 0.25, 0, 100);
    else if (s.approval > 60) s.stability = this.clamp(s.stability + 0.08, 0, 100);

    /* relations drift */
    Object.keys(s.relations).forEach(id => {
      const anchor = s.allies.includes(id) ? 78 : 50;
      s.relations[id] += (anchor - s.relations[id]) * 0.004;
    });

    /* ambient media */
    if (Math.random() < 0.4) {
      const f = this.pick(FLAVOR_NEWS);
      this.pushNews(f.text, f.tone);
    }
    if (Math.random() < 0.35) this.pushPulse(this.moodPulse());

    /* decision events */
    this.maybeFireEvent();

    /* achievements */
    if (s.week >= 14) this.checkAchievement('first100');
    if (s.approval >= 75) this.checkAchievement('beloved');
    if (bal > 0) this.checkAchievement('surplus');
    if (Object.values(s.relations).some(r => r >= 90)) this.checkAchievement('peacemaker');
    if (s.billsPassed >= 5) this.checkAchievement('reformer');
    if (s.tradeDeals.length >= 5) this.checkAchievement('trade_titan');
    const emerging = ['ind', 'bra', 'tur', 'zaf'].includes(s.country);
    if (g >= (emerging ? 8 : 4)) this.checkAchievement('boom');

    /* end states */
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
      this.runElection();
    }

    this.save();
    return report;
  },

  /* ══════════ PARLIAMENT ══════════ */
  voteForecast(policyId) {
    const s = this.state;
    const def = this.policyDef(policyId);
    const party = this.partyDef(s.party);
    let yes = s.seats;
    yes += (s.approval - 50) * 0.25;
    if (def.lean === party.lean) yes += 7;
    else if (def.lean === 'center' || party.lean === 'center') yes += 2;
    else yes -= 6;
    const p = s.policies[policyId];
    if (p?.whipped) yes += 9;
    return this.clamp(yes, 8, 95);
  },

  holdVote(policyId, report) {
    const s = this.state;
    const def = this.policyDef(policyId);
    const p = s.policies[policyId];
    const c = this.countryDef(s.country);
    const yes = this.clamp(this.voteForecast(policyId) + this.rand(-6, 6), 5, 96);
    const yesR = Math.round(yes), noR = 100 - yesR;
    const passed = yes > 50;
    s.voteRecords[policyId] = { yes: yesR, no: noR, passed, week: s.week, whipped: !!p.whipped };
    if (passed) {
      p.status = 'active';
      s.billsPassed++;
      this.applyFx(def.fx);
      if (p.whipped) this.checkAchievement('iron_whip');
      this.pushNews(this.fill(`${c.legislature} PASSES the ${def.name}, ${yesR}–${noR}. {leader} signs it into law at a packed ceremony.`), 'good');
      this.pushLog(`Passed: ${def.name} (${yesR}–${noR})`);
      this.pushPulse(yesR > 60 ? 'love' : 'like');
      report?.items.push({ icon: def.icon, text: `${def.name} passed ${yesR}–${noR}` });
    } else {
      delete s.policies[policyId];
      s.treasury += def.cost / 2; // partial refund of prep costs
      s.approval = this.clamp(s.approval - 2, 1, 99);
      this.pushNews(this.fill(`${c.legislature} REJECTS the ${def.name}, ${yesR}–${noR}. A bruising defeat for {leader}.`), 'bad');
      this.pushLog(`Defeated: ${def.name} (${yesR}–${noR})`);
      this.pushPulse('angry');
      report?.items.push({ icon: '✗', text: `${def.name} defeated ${yesR}–${noR}` });
    }
  },

  startPolicy(id) {
    const s = this.state;
    const def = this.policyDef(id);
    if (!def || s.policies[id]) return { ok: false, msg: 'Already on the agenda.' };
    if (!this.canAfford(def.cost)) return { ok: false, msg: "Markets won't lend any more — reduce the debt first." };
    this.spend(def.cost);
    s.policies[id] = { status: 'passing', weeksLeft: def.weeks, whipped: false, fastTracked: false };
    delete s.voteRecords[id];
    this.pushNews(this.fill(`{leader} sends the ${def.name} to ${this.countryDef(s.country).legislature}; floor debate expected to run ${def.weeks} weeks.`), 'neutral');
    this.pushLog(`Introduced: ${def.name}`);
    this.save();
    return { ok: true };
  },

  whipVotes(id) {
    const s = this.state;
    const p = s.policies[id];
    if (!p || p.status !== 'passing') return { ok: false, msg: 'No vote pending on this bill.' };
    if (p.whipped) return { ok: false, msg: 'The whips are already working this one.' };
    if (s.pc < 20) return { ok: false, msg: 'Not enough political capital (need 20).' };
    s.pc -= 20;
    p.whipped = true;
    this.pushNews(this.fill(`Party whips lean hard on wavering legislators over the ${this.policyDef(id).name}; "robust conversations" reported.`), 'neutral');
    this.save();
    return { ok: true };
  },

  fastTrack(id) {
    const s = this.state;
    const p = s.policies[id];
    if (!p || p.status !== 'passing') return { ok: false, msg: 'No debate to accelerate.' };
    if (p.fastTracked) return { ok: false, msg: 'Already fast-tracked.' };
    if (s.pc < 15) return { ok: false, msg: 'Not enough political capital (need 15).' };
    s.pc -= 15;
    p.fastTracked = true;
    p.weeksLeft = Math.max(1, Math.ceil(p.weeksLeft / 2));
    this.pushNews(this.fill(`Government invokes emergency procedure to fast-track the ${this.policyDef(id).name}; opposition cries foul.`), 'neutral');
    this.save();
    return { ok: true };
  },

  repealPolicy(id) {
    const s = this.state;
    const def = this.policyDef(id);
    if (!def || !s.policies[id]) return;
    const wasActive = s.policies[id].status === 'active';
    delete s.policies[id];
    if (wasActive) {
      s.approval = this.clamp(s.approval - 3, 1, 99);
      this.pushNews(this.fill(`Government repeals the ${def.name}; beneficiaries cry betrayal.`), 'bad');
      this.pushLog(`Repealed: ${def.name}`);
      this.pushPulse('angry');
    } else {
      this.pushNews(this.fill(`${def.name} withdrawn before the vote.`), 'neutral');
    }
    this.save();
  },

  /* ══════════ EVENTS & CABINET ══════════ */
  maybeFireEvent() {
    const s = this.state;
    if (s.pendingDecision || s.gameOver || s.week < 3) return;
    if (Math.random() > 0.30) return;
    const pool = EVENTS.filter(e => {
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

    /* scandal events name a random minister */
    if (chosen.ministerScandal) {
      const m = this.pick(s.ministers);
      s.pendingMinisterName = m.name;
      s.pendingMinisterRole = m.role;
    } else {
      s.pendingMinisterName = null;
      s.pendingMinisterRole = null;
    }

    /* cabinet advice */
    const adviser = s.ministers.find(m => m.portfolio === chosen.portfolio) || s.ministers.find(m => m.portfolio === 'press');
    if (adviser) {
      const optIndex = Math.floor(this.rand(0, chosen.options.length));
      const stance = adviser.competence >= 7 ? 'bold' : adviser.competence >= 5 ? 'cautious' : 'worried';
      const tpl = this.pick(ADVICE[stance]);
      s.pendingAdvice = {
        name: adviser.name, role: adviser.role, icon: adviser.icon, optIndex,
        text: this.fill(tpl.replace('{opt}', chosen.options[optIndex].label)),
      };
    } else {
      s.pendingAdvice = null;
    }
  },

  resolveDecision(optionIndex) {
    const s = this.state;
    const ev = EVENTS.find(e => e.id === s.pendingDecision);
    if (!ev) { s.pendingDecision = null; return; }
    const opt = ev.options[optionIndex];
    if (!opt) return;
    this.applyFx(opt.fx);
    this.applyRel(opt.rel);
    if (opt.pc) s.pc = this.clamp(s.pc + opt.pc, 0, 100);
    if (opt.treasury) {
      if (opt.treasury < 0) this.spend(-opt.treasury);
      else s.treasury += opt.treasury;
    }
    if (opt.fireMinister && s.pendingMinisterName) this.replaceMinisterByName(s.pendingMinisterName);
    this.pushNews(this.fill(opt.news), 'neutral');
    this.pushLog(`${ev.title} — chose "${opt.label}"`);
    const netApproval = opt.fx?.approval || 0;
    this.pushPulse(netApproval >= 3 ? 'love' : netApproval > 0 ? 'like' : netApproval < -2 ? 'angry' : this.moodPulse());
    s.pendingDecision = null;
    s.pendingAdvice = null;
    s.pendingMinisterName = null;
    s.pendingMinisterRole = null;
    this.save();
  },

  replaceMinisterByName(name) {
    const s = this.state;
    const idx = s.ministers.findIndex(m => m.name === name);
    if (idx === -1) return;
    const old = s.ministers[idx];
    let newName;
    do { newName = this.pick(MINISTER_NAMES); } while (s.ministers.some(m => m.name === newName));
    s.ministers[idx] = {
      ...old, name: newName,
      competence: Math.round(this.rand(4, 9)),
      loyalty: Math.round(this.rand(5, 9)),
    };
  },

  reshuffleMinister(portfolio) {
    const s = this.state;
    const m = s.ministers.find(x => x.portfolio === portfolio);
    if (!m) return { ok: false, msg: 'No such minister.' };
    if (s.pc < 10) return { ok: false, msg: 'Not enough political capital (need 10).' };
    s.pc -= 10;
    const oldName = m.name;
    this.replaceMinisterByName(oldName);
    const fresh = s.ministers.find(x => x.portfolio === portfolio);
    s.approval = this.clamp(s.approval - 1, 1, 99);
    this.pushNews(this.fill(`Cabinet reshuffle: ${oldName} out, ${fresh.name} takes over as ${fresh.role}.`), 'neutral');
    this.pushLog(`Reshuffled ${fresh.role}: ${oldName} → ${fresh.name}`);
    this.save();
    return { ok: true };
  },

  /* ══════════ TAXES & BUDGET ══════════ */
  setTax(kind, value) {
    const s = this.state;
    const old = s.taxes[kind];
    value = this.clamp(Math.round(value), 0, 60);
    if (value === old) return;
    let delta = value - old;
    if (delta > 0 && this.partyDef(s.party).lean === 'right') delta *= 1.3; // base hates hikes more
    s.approval = this.clamp(s.approval - delta * 0.35, 1, 99);
    s.taxes[kind] = value;
    if (Math.abs(delta) >= 3) this.pushPulse(delta > 0 ? 'angry' : 'like');
    this.save();
  },

  setDeptBudget(deptId, level) {
    const s = this.state;
    level = this.clamp(Math.round(level / 5) * 5, 50, 150);
    const old = s.budget[deptId] || 100;
    if (level === old) return;
    const dept = DEPARTMENTS.find(d => d.id === deptId);
    if (level < old && old - level >= 20 && this.partyDef(s.party).lean === 'left' && ['health', 'welfare', 'education'].includes(deptId)) {
      s.approval = this.clamp(s.approval - 1.5, 1, 99); // base revolt at deep social cuts
    }
    s.budget[deptId] = level;
    if (Math.abs(level - old) >= 20) {
      this.pushNews(this.fill(`${dept.name} budget ${level > old ? 'boosted' : 'cut'} to ${level}% of baseline in spending revision.`), level > old ? 'good' : 'bad');
    }
    this.save();
  },

  /* ══════════ DIPLOMACY ══════════ */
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
    const act = DIPLO_ACTIONS.find(a => a.id === actionId);
    const nation = this.worldDef(nationId);
    if (!act || !nation) return { ok: false, msg: 'Unknown action.' };
    const key = `${actionId}:${nationId}`;
    if (act.cooldown && s.diploCooldowns[key] && s.week < s.diploCooldowns[key]) {
      return { ok: false, msg: `Too soon — available in ${s.diploCooldowns[key] - s.week} wk.` };
    }
    if (act.cost && !this.canAfford(act.cost)) return { ok: false, msg: "Markets won't lend any more — reduce the debt first." };
    const rel = s.relations[nationId];
    const foreign = s.ministers.find(m => m.portfolio === 'foreign');
    const diploMult = foreign ? 1 + (foreign.competence - 6) * 0.05 : 1;

    switch (actionId) {
      case 'summit':
        this.spend(act.cost);
        s.relations[nationId] = this.clamp(rel + this.rand(4, 8) * diploMult, 0, 100);
        s.reputation = this.clamp(s.reputation + 0.5, 0, 100);
        this.pushNews(this.fill(`{leader} hosts ${nation.name}'s leadership for a bilateral summit; joint statement cites "renewed warmth."`), 'good');
        break;
      case 'aid':
        this.spend(act.cost);
        s.relations[nationId] = this.clamp(rel + this.rand(8, 13) * diploMult, 0, 100);
        s.reputation = this.clamp(s.reputation + 1.5, 0, 100);
        this.pushNews(this.fill(`{nation} announces $${act.cost}B development package for ${nation.name}.`), 'good');
        break;
      case 'trade':
        if (rel < act.minRel) return { ok: false, msg: `Relations too cool (need ${act.minRel}+).` };
        if (s.tradeDeals.includes(nationId)) return { ok: false, msg: 'Trade deal already in force.' };
        if (s.sanctions.includes(nationId)) return { ok: false, msg: 'Lift sanctions first.' };
        this.spend(act.cost);
        s.tradeDeals.push(nationId);
        s.relations[nationId] = this.clamp(rel + 6, 0, 100);
        this.pushNews(this.fill(`{nation} and ${nation.name} sign sweeping free-trade agreement; bilateral trade projected to jump 60%.`), 'good');
        this.pushLog(`Trade deal signed with ${nation.name}.`);
        this.pushPulse('like');
        break;
      case 'alliance':
        if (rel < act.minRel) return { ok: false, msg: `Relations too cool (need ${act.minRel}+).` };
        if (s.allies.includes(nationId)) return { ok: false, msg: 'Already a formal ally.' };
        this.spend(act.cost);
        s.allies.push(nationId);
        s.stability = this.clamp(s.stability + 3, 0, 100);
        s.reputation = this.clamp(s.reputation + 3, 0, 100);
        this.pushNews(this.fill(`Historic: {nation} and ${nation.name} sign mutual defense pact.`), 'good');
        this.pushLog(`Alliance formed with ${nation.name}.`);
        this.checkAchievement('alliance');
        break;
      case 'sanction':
        if (s.sanctions.includes(nationId)) {
          s.sanctions = s.sanctions.filter(x => x !== nationId);
          s.relations[nationId] = this.clamp(rel + 5, 0, 100);
          this.pushNews(this.fill(`{nation} lifts sanctions on ${nation.name} in gesture of détente.`), 'neutral');
          this.pushLog(`Sanctions lifted on ${nation.name}.`);
          this.save();
          return { ok: true, lifted: true };
        }
        if (s.allies.includes(nationId)) return { ok: false, msg: "You can't sanction a formal ally." };
        s.sanctions.push(nationId);
        s.tradeDeals = s.tradeDeals.filter(x => x !== nationId);
        s.relations[nationId] = this.clamp(rel - 15, 0, 100);
        s.approval = this.clamp(s.approval + (rel < 40 ? 1.5 : -1.5), 1, 99);
        this.pushNews(this.fill(`{nation} imposes sweeping sanctions on ${nation.name}; bilateral trade halts.`), 'bad');
        this.pushLog(`Sanctions imposed on ${nation.name}.`);
        break;
      case 'denounce':
        s.relations[nationId] = this.clamp(rel - 6, 0, 100);
        s.approval = this.clamp(s.approval + (rel < 40 ? 1 : -1), 1, 99);
        this.pushNews(this.fill(`{leader} publicly condemns ${nation.name}'s conduct as "unacceptable on the world stage."`), 'neutral');
        break;
      default:
        return { ok: false, msg: 'Unknown action.' };
    }
    if (act.cooldown) s.diploCooldowns[key] = s.week + act.cooldown;
    this.save();
    return { ok: true };
  },

  /* ══════════ PLEDGES & ELECTIONS ══════════ */
  pledgeContext() {
    const s = this.state;
    return {
      ...s,
      growthEff: this.effectiveGrowth(),
      activeCats: Object.keys(s.policies)
        .filter(id => s.policies[id].status === 'active')
        .map(id => this.policyDef(id)?.cat),
    };
  },
  evalPledges() {
    const ctx = this.pledgeContext();
    const kept = [], broken = [];
    this.state.pledges.forEach(pid => {
      const p = PLEDGES.find(x => x.id === pid);
      if (!p) return;
      (p.check(ctx) ? kept : broken).push(p);
    });
    return { kept, broken };
  },

  runElection() {
    const s = this.state;
    const econScore = this.clamp(this.effectiveGrowth() * 6 + 50 - Math.max(0, s.inflation - 3) * 4, 0, 100);
    const { kept, broken } = this.evalPledges();
    const pledgeAdj = kept.length * 3 - broken.length * 4;
    const score = s.approval * 0.6 + econScore * 0.25 + s.stability * 0.15;
    const share = this.clamp(Math.round(score * 0.72 + 14 + pledgeAdj + this.rand(-4, 4)), 15, 82);
    s.pledgeHistory.push({ term: s.term, kept: kept.map(p => p.name), broken: broken.map(p => p.name) });
    if (kept.length === s.pledges.length && s.pledges.length > 0) this.checkAchievement('promise_keeper');
    if (share > 50) {
      s.term++;
      s.electionsWon++;
      s.seats = this.clamp(Math.round(s.seats + (share - 50) * 0.4), 30, 68);
      this.checkAchievement('reelected');
      if (share >= 60) this.checkAchievement('landslide');
      s.electionResult = { won: true, share, term: s.term, kept: kept.map(p => p.name), broken: broken.map(p => p.name), seats: s.seats };
      this.pushNews(this.fill(`{leader} RE-ELECTED with ${share}% of the vote. "The work continues."`), 'good');
      this.pushLog(`Won re-election with ${share}%. Term ${s.term} begins.`);
      this.pushPulse('love');
    } else {
      s.gameOver = {
        type: 'election', title: 'Voted Out', share,
        body: `The people have spoken: ${share}% was not enough. You concede at midnight, congratulate your successor, and begin drafting the memoirs.`,
        kept: kept.map(p => p.name), broken: broken.map(p => p.name),
      };
      this.pushLog(`Lost the election with ${share}%.`);
    }
  },

  /* ══════════ MISC ══════════ */
  checkAchievement(id) {
    const s = this.state;
    if (s.achievements.includes(id)) return false;
    s.achievements.push(id);
    const a = ACHIEVEMENTS.find(x => x.id === id);
    if (a) this.pushLog(`Achievement unlocked: ${a.name}`);
    return a || false;
  },

  legacyScore() {
    const s = this.state;
    return Math.round(
      s.approval * 1.2 + s.stability * 0.8 + s.reputation * 0.8 +
      s.achievements.length * 15 + s.electionsWon * 60 +
      s.billsPassed * 10 + s.tradeDeals.length * 8 + s.week * 0.15
    );
  },
};
