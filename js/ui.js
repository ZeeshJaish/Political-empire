/* ════════════════════════════════════════════════════════════
   Executive Order — ui.js
   Rendering: tabs, modals, sliders, sparkline, toasts.
   ════════════════════════════════════════════════════════════ */

const UI = {
  currentTab: 'office',
  el: id => document.getElementById(id),
  esc(str) {
    return String(str).replace(/[&<>"']/g, ch => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  },

  fmtMoney(v) {
    const sign = v < 0 ? '−' : '';
    const a = Math.abs(v);
    if (a >= 1000) return `${sign}$${(a / 1000).toFixed(a >= 10000 ? 1 : 2)}T`;
    return `${sign}$${a.toFixed(a < 10 ? 1 : 0)}B`;
  },
  fmtPct(v, dp = 1) { return `${v.toFixed(dp)}%`; },

  toast(text, tone) {
    const wrap = this.el('toast-wrap');
    const t = document.createElement('div');
    t.className = `toast ${tone || ''}`;
    t.innerHTML = text;
    wrap.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 350);
    }, 2600);
  },

  /* ── screens ── */
  showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    this.el(id).classList.add('active');
    window.scrollTo(0, 0);
  },

  /* ── country select ── */
  selectedCountry: null,
  renderCountryList() {
    const list = this.el('country-list');
    list.innerHTML = DATA.countries.map(c => `
      <button class="country-card ${this.selectedCountry === c.id ? 'selected' : ''}" data-country="${c.id}">
        <div class="cc-top">
          <span class="cc-flag">${c.flag}</span>
          <div class="cc-names">
            <span class="cc-name">${this.esc(c.name)}</span>
            <span class="cc-diff diff-${c.difficulty.toLowerCase().replace(/ /g, '-')}">${c.difficulty}</span>
          </div>
        </div>
        <p class="cc-blurb">${this.esc(c.blurb)}</p>
        <div class="cc-stats">
          <span>GDP ${this.fmtMoney(c.gdp)}</span>
          <span>Growth ${c.growth}%</span>
          <span>Unemp ${c.unemployment}%</span>
        </div>
      </button>
    `).join('');
    list.querySelectorAll('.country-card').forEach(card => {
      card.addEventListener('click', () => {
        this.selectedCountry = card.dataset.country;
        list.querySelectorAll('.country-card').forEach(x => x.classList.toggle('selected', x === card));
        this.updateStartButton();
      });
    });
  },
  updateStartButton() {
    this.el('btn-start').disabled = !this.selectedCountry;
  },

  /* ── HUD ── */
  renderHud() {
    const s = Engine.state;
    const c = Engine.countryDef(s.country);
    this.el('hud-flag').textContent = c.flag;
    this.el('hud-country').textContent = c.name;
    this.el('hud-date').textContent = Engine.fmtDate(s.week);
    const ap = this.el('hud-approval');
    ap.textContent = `${Math.round(s.approval)}%`;
    const pill = this.el('approval-pill');
    pill.classList.remove('good', 'warn', 'bad');
    pill.classList.add(s.approval >= 55 ? 'good' : s.approval >= 35 ? 'warn' : 'bad');
    const yr = Math.floor(s.week / 52) + 1;
    const wkInYear = (s.week % 52) + 1;
    this.el('adv-week-label').textContent = `Week ${wkInYear} · Year ${yr} · Term ${s.term}`;
    const dot = this.el('news-dot');
    dot.classList.toggle('hidden', s.unreadNews === 0 || this.currentTab === 'news');
  },

  /* ── tab switching ── */
  switchTab(tab) {
    this.currentTab = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    if (tab === 'news') { Engine.state.unreadNews = 0; Engine.save(); }
    this.renderTab();
    this.renderHud();
    this.el('tab-content').scrollTop = 0;
  },

  renderTab() {
    const map = {
      office: () => this.renderOffice(),
      nation: () => this.renderNation(),
      world: () => this.renderWorld(),
      news: () => this.renderNews(),
      legacy: () => this.renderLegacy(),
    };
    this.el('tab-content').innerHTML = map[this.currentTab]();
    this.bindTabEvents();
  },

  refresh() { this.renderHud(); this.renderTab(); },

  sparkline(values, w = 300, h = 56) {
    if (values.length < 2) values = [values[0] || 50, values[0] || 50];
    const shown = values.slice(-60);
    const min = Math.min(...shown), max = Math.max(...shown);
    const span = Math.max(max - min, 4);
    const lo = (min + max) / 2 - span / 2;
    const pts = shown.map((v, i) => {
      const x = (i / (shown.length - 1)) * w;
      const y = h - 6 - ((v - lo) / span) * (h - 12);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polyline points="${pts.join(' ')}" fill="none" stroke="var(--gold)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <polygon points="0,${h} ${pts.join(' ')} ${w},${h}" fill="url(#sparkfill)" opacity="0.35"/>
      <defs><linearGradient id="sparkfill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--gold)" stop-opacity="0.5"/>
        <stop offset="1" stop-color="var(--gold)" stop-opacity="0"/>
      </linearGradient></defs>
    </svg>`;
  },

  meter(label, value, max = 100) {
    const pct = Math.max(0, Math.min(100, (value / max) * 100));
    const cls = pct >= 60 ? 'm-good' : pct >= 35 ? 'm-warn' : 'm-bad';
    return `<div class="meter">
      <div class="meter-head"><span>${label}</span><b>${Math.round(value)}</b></div>
      <div class="meter-track"><div class="meter-fill ${cls}" style="width:${pct}%"></div></div>
    </div>`;
  },

  /* ══════════ OFFICE TAB ══════════ */
  renderOffice() {
    const s = Engine.state;
    const c = Engine.countryDef(s.country);
    const bal = Engine.weeklyBalance();
    const g = Engine.effectiveGrowth();
    const weeksToElection = TERM_WEEKS - (s.week % TERM_WEEKS);
    const trend = s.approvalHistory.length > 4
      ? s.approval - s.approvalHistory[s.approvalHistory.length - 5] : 0;
    const trendStr = trend > 0.5 ? `<span class="up">▲ ${trend.toFixed(1)}</span>`
      : trend < -0.5 ? `<span class="down">▼ ${Math.abs(trend).toFixed(1)}</span>`
      : `<span class="flat">— steady</span>`;

    return `
    <section class="office">
      <div class="card hero-card">
        <div class="hero-head">
          <div>
            <p class="eyebrow">${this.esc(c.title)} ${this.esc(s.leader)}</p>
            <h2 class="hero-approval">${Math.round(s.approval)}<span class="hero-pct">%</span></h2>
            <p class="hero-sub">national approval ${trendStr}</p>
          </div>
          <div class="hero-seal">${c.flag}</div>
        </div>
        ${this.sparkline(s.approvalHistory)}
      </div>

      <div class="stat-grid">
        <div class="stat"><span class="st-label">GDP Growth</span><b class="${g >= 1.5 ? 'up' : g < 0 ? 'down' : ''}">${this.fmtPct(g)}</b></div>
        <div class="stat"><span class="st-label">Inflation</span><b class="${s.inflation > 5 ? 'down' : ''}">${this.fmtPct(s.inflation)}</b></div>
        <div class="stat"><span class="st-label">Unemployment</span><b class="${s.unemployment > 8 ? 'down' : ''}">${this.fmtPct(s.unemployment)}</b></div>
        <div class="stat"><span class="st-label">GDP</span><b>${this.fmtMoney(s.gdp)}</b></div>
        <div class="stat"><span class="st-label">Treasury</span><b>${this.fmtMoney(s.treasury)}</b></div>
        <div class="stat"><span class="st-label">Weekly Balance</span><b class="${bal >= 0 ? 'up' : 'down'}">${bal >= 0 ? '+' : ''}${this.fmtMoney(bal)}</b></div>
      </div>

      <div class="card">
        <h3 class="card-title">State of the Nation</h3>
        ${this.meter('Stability', s.stability)}
        ${this.meter('Global Reputation', s.reputation)}
        ${this.meter('Military Strength', s.military, 120)}
      </div>

      <div class="card election-card">
        <div class="ec-row">
          <span class="ec-icon">🗳</span>
          <div>
            <b>Next election</b>
            <p>${weeksToElection} weeks away — voters remember the last year most.</p>
          </div>
        </div>
      </div>
    </section>`;
  },

  /* ══════════ NATION TAB ══════════ */
  renderNation() {
    const s = Engine.state;
    const rev = Engine.yearlyRevenue();
    const spend = Engine.yearlySpending();
    const bal = rev - spend;
    const debtRatio = (s.debt / s.gdp) * 100;

    const taxSlider = (kind, label, note) => `
      <div class="tax-row">
        <div class="tax-head">
          <span>${label}</span>
          <b id="taxval-${kind}">${s.taxes[kind]}%</b>
        </div>
        <input type="range" class="tax-slider" data-tax="${kind}" min="0" max="60" step="1" value="${s.taxes[kind]}">
        <p class="tax-note">${note}</p>
      </div>`;

    const agenda = DATA.policies.map(p => {
      const st = s.policies[p.id];
      let chip = '';
      if (st?.status === 'active') chip = `<span class="chip chip-active">In force</span>`;
      else if (st?.status === 'passing') chip = `<span class="chip chip-passing">In parliament · ${st.weeksLeft} wk</span>`;
      else chip = `<span class="chip">${this.fmtMoney(p.cost)}${p.upkeep ? ` + ${p.upkeep < 0 ? 'saves ' : ''}${this.fmtMoney(Math.abs(p.upkeep))}/yr` : ''}</span>`;
      return `
      <button class="policy-row ${st ? 'engaged' : ''}" data-policy="${p.id}">
        <span class="pr-icon">${p.icon}</span>
        <div class="pr-body">
          <div class="pr-title"><b>${this.esc(p.name)}</b>${chip}</div>
          <p class="pr-cat">${p.cat}</p>
        </div>
        <span class="pr-chev">›</span>
      </button>`;
    }).join('');

    return `
    <section>
      <div class="card">
        <h3 class="card-title">National Budget</h3>
        <div class="budget-grid">
          <div><span class="st-label">Revenue / yr</span><b class="up">${this.fmtMoney(rev)}</b></div>
          <div><span class="st-label">Spending / yr</span><b>${this.fmtMoney(spend)}</b></div>
          <div><span class="st-label">Balance / yr</span><b class="${bal >= 0 ? 'up' : 'down'}">${bal >= 0 ? '+' : ''}${this.fmtMoney(bal)}</b></div>
          <div><span class="st-label">Debt / GDP</span><b class="${debtRatio > 110 ? 'down' : ''}">${debtRatio.toFixed(0)}%</b></div>
        </div>
        <p class="hint">Deficits are borrowed automatically — interest compounds into next year's spending.</p>
      </div>

      <div class="card">
        <h3 class="card-title">Taxation</h3>
        ${taxSlider('income', 'Income Tax', 'Hits every paycheck. Hikes cost approval fast.')}
        ${taxSlider('corporate', 'Corporate Tax', 'Business investment — and growth — is sensitive to this one.')}
        ${taxSlider('sales', 'Sales / VAT', 'Broad and quiet, but regressive. Fuels inflation complaints.')}
      </div>

      <div class="card">
        <h3 class="card-title">Policy Agenda</h3>
        <p class="hint">Bills take weeks to clear parliament. Upkeep hits the budget every year they're in force.</p>
        <div class="policy-list">${agenda}</div>
      </div>
    </section>`;
  },

  /* ══════════ WORLD TAB ══════════ */
  renderWorld() {
    const s = Engine.state;
    const rows = DATA.world
      .filter(w => w.id !== s.country)
      .sort((a, b) => s.relations[b.id] - s.relations[a.id])
      .map(w => {
        const r = Math.round(s.relations[w.id]);
        const st = Engine.diploStatus(w.id);
        const marks = [
          s.allies.includes(w.id) ? '🛡' : '',
          s.tradeDeals.includes(w.id) ? '📦' : '',
          s.sanctions.includes(w.id) ? '⛔' : '',
        ].join('');
        return `
        <button class="nation-row" data-nation="${w.id}">
          <span class="nr-flag">${w.flag}</span>
          <div class="nr-body">
            <div class="nr-title"><b>${this.esc(w.name)}</b><span class="nr-marks">${marks}</span></div>
            <div class="rel-track"><div class="rel-fill rel-${st.cls}" style="width:${r}%"></div></div>
          </div>
          <div class="nr-right"><b>${r}</b><span class="nr-status s-${st.cls}">${st.label}</span></div>
        </button>`;
      }).join('');

    return `
    <section>
      <div class="card world-summary">
        <div class="ws-item"><b>${s.allies.length}</b><span>Allies</span></div>
        <div class="ws-item"><b>${s.tradeDeals.length}</b><span>Trade deals</span></div>
        <div class="ws-item"><b>${s.sanctions.length}</b><span>Sanctions</span></div>
        <div class="ws-item"><b>${Math.round(s.reputation)}</b><span>Reputation</span></div>
      </div>
      <p class="hint world-hint">Tap a nation to negotiate — summits, aid, trade, alliances, sanctions.</p>
      <div class="nation-list">${rows}</div>
    </section>`;
  },

  /* ── nation detail sheet ── */
  openNationSheet(nationId) {
    const s = Engine.state;
    const w = Engine.worldDef(nationId);
    const r = Math.round(s.relations[nationId]);
    const st = Engine.diploStatus(nationId);
    const actions = DATA.diploActions.map(a => {
      const key = `${a.id}:${nationId}`;
      const cdUntil = s.diploCooldowns[key];
      const onCd = a.cooldown && cdUntil && s.week < cdUntil;
      let label = a.name, disabled = false, sub = a.desc;
      if (a.id === 'sanction' && s.sanctions.includes(nationId)) { label = 'Lift Sanctions'; sub = 'End the embargo, thaw relations slightly.'; }
      if (a.id === 'trade' && s.tradeDeals.includes(nationId)) { disabled = true; sub = 'Trade deal already in force.'; }
      if (a.id === 'alliance' && s.allies.includes(nationId)) { disabled = true; sub = 'Already a formal ally.'; }
      if (a.minRel && r < a.minRel && !disabled) sub = `${a.desc}`;
      if (onCd) { disabled = true; sub = `Available again in ${cdUntil - s.week} wk.`; }
      return `
      <button class="diplo-btn ${disabled ? 'disabled' : ''}" data-action="${a.id}" data-nation="${nationId}" ${disabled ? 'disabled' : ''}>
        <span class="db-icon">${a.icon}</span>
        <div class="db-body"><b>${label}${a.cost ? ` <i class="db-cost">${this.fmtMoney(a.cost)}</i>` : ''}</b><p>${sub}</p></div>
      </button>`;
    }).join('');

    this.openSheet(`
      <div class="sheet-nation-head">
        <span class="sn-flag">${w.flag}</span>
        <div><h3>${this.esc(w.name)}</h3>
        <p class="sn-sub"><span class="nr-status s-${st.cls}">${st.label}</span> · Relations ${r}/100 · Power ${w.power}</p></div>
      </div>
      <div class="rel-track big"><div class="rel-fill rel-${st.cls}" style="width:${r}%"></div></div>
      <div class="diplo-list">${actions}</div>
      <button class="btn btn-outline btn-block" data-close-sheet>Close</button>
    `);
  },

  /* ── policy detail sheet ── */
  openPolicySheet(policyId) {
    const s = Engine.state;
    const p = DATA.policies.find(d => d.id === policyId);
    const st = s.policies[policyId];
    const fxList = Object.entries(p.fx).map(([k, v]) => {
      const nice = { approval: 'Approval', stability: 'Stability', reputation: 'Reputation', military: 'Military', growth: 'Growth', inflation: 'Inflation', unemployment: 'Unemployment' }[k] || k;
      const good = (k === 'unemployment' || k === 'inflation') ? v < 0 : v > 0;
      return `<span class="fx-chip ${good ? 'fx-good' : 'fx-bad'}">${nice} ${v > 0 ? '+' : ''}${v}</span>`;
    }).join('');
    let action = '';
    if (!st) {
      const afford = Engine.canAfford(p.cost);
      const borrowed = s.treasury < p.cost;
      action = `<button class="btn btn-gold btn-block" data-enact="${p.id}" ${afford ? '' : 'disabled'}>
        ${afford ? `Send to Parliament · ${this.fmtMoney(p.cost)}${borrowed && p.cost > 0 ? ' (borrowed)' : ''}` : 'Markets refuse to lend — pay down debt first'}</button>`;
    } else if (st.status === 'passing') {
      action = `<p class="sheet-status">🏛 In parliament — ${st.weeksLeft} week${st.weeksLeft === 1 ? '' : 's'} of debate left.</p>
        <button class="btn btn-outline btn-block" data-repeal="${p.id}">Withdraw the Bill</button>`;
    } else {
      action = `<p class="sheet-status">✓ In force. Upkeep ${p.upkeep < 0 ? 'saves' : 'costs'} ${this.fmtMoney(Math.abs(p.upkeep))}/yr.</p>
        <button class="btn btn-outline btn-block danger" data-repeal="${p.id}">Repeal (−3 approval)</button>`;
    }
    this.openSheet(`
      <div class="sheet-policy-head"><span class="sp-icon">${p.icon}</span>
        <div><h3>${this.esc(p.name)}</h3><p class="sn-sub">${p.cat} · ${p.weeks} weeks to pass</p></div></div>
      <p class="sheet-desc">${this.esc(p.desc)}</p>
      <div class="fx-row">${fxList || '<span class="fx-chip">Long-term effects</span>'}</div>
      <div class="sheet-costs">
        <div><span class="st-label">Up-front</span><b>${this.fmtMoney(p.cost)}</b></div>
        <div><span class="st-label">${p.upkeep < 0 ? 'Saves / yr' : 'Upkeep / yr'}</span><b>${this.fmtMoney(Math.abs(p.upkeep))}</b></div>
      </div>
      ${action}
      <button class="btn btn-ghost btn-block" data-close-sheet>Close</button>
    `);
  },

  /* ══════════ NEWS TAB ══════════ */
  renderNews() {
    const s = Engine.state;
    if (!s.news.length) return `<section><p class="empty">A quiet week in the republic. It won't last.</p></section>`;
    const items = s.news.map(n => `
      <article class="news-item tone-${n.tone}">
        <div class="ni-meta"><span class="ni-source">NATIONAL WIRE</span><span>${Engine.fmtDate(n.week)}</span></div>
        <p>${this.esc(n.text)}</p>
      </article>`).join('');
    return `<section class="news-feed">
      <div class="ticker"><div class="ticker-inner">BREAKING · ${this.esc(s.news[0].text)} · </div></div>
      ${items}
    </section>`;
  },

  /* ══════════ LEGACY TAB ══════════ */
  renderLegacy() {
    const s = Engine.state;
    const c = Engine.countryDef(s.country);
    const years = (s.week / 52).toFixed(1);
    const ach = DATA.achievements.map(a => {
      const got = s.achievements.includes(a.id);
      return `<div class="ach ${got ? 'got' : ''}">
        <span class="ach-star">${got ? '★' : '☆'}</span>
        <div><b>${a.name}</b><p>${a.desc}</p></div>
      </div>`;
    }).join('');
    const log = s.log.slice(0, 40).map(l => `
      <div class="log-row"><span class="log-date">${Engine.fmtDate(l.week)}</span><p>${this.esc(l.text)}</p></div>`).join('');

    return `
    <section>
      <div class="card legacy-hero">
        <p class="eyebrow">${this.esc(c.title)} of ${this.esc(c.name)}</p>
        <h2 class="legacy-name">${this.esc(s.leader)}</h2>
        <div class="legacy-stats">
          <div><b>${years}</b><span>years served</span></div>
          <div><b>${s.term}</b><span>term</span></div>
          <div><b>${Engine.legacyScore()}</b><span>legacy score</span></div>
        </div>
      </div>
      <div class="card">
        <h3 class="card-title">Achievements</h3>
        <div class="ach-list">${ach}</div>
      </div>
      <div class="card">
        <h3 class="card-title">Presidential Record</h3>
        <div class="log-list">${log || '<p class="empty">Your story starts now.</p>'}</div>
      </div>
      <button class="btn btn-outline btn-block danger" id="btn-resign">Resign & Start Over</button>
    </section>`;
  },

  /* ══════════ modals ══════════ */
  openSheet(html) {
    this.el('sheet-content').innerHTML = html;
    this.el('modal-sheet').classList.remove('hidden');
    this.bindSheetEvents();
  },
  closeSheet() { this.el('modal-sheet').classList.add('hidden'); },

  showDecision() {
    const s = Engine.state;
    const ev = DATA.events.find(e => e.id === s.pendingDecision);
    if (!ev) return;
    this.el('dm-title').textContent = ev.title;
    this.el('dm-body').textContent = Engine.fillTemplate(ev.body);
    document.querySelector('.dm-classified').textContent = `Presidential Daily Brief · ${ev.tag}`;
    this.el('dm-options').innerHTML = ev.options.map((o, i) => `
      <button class="dm-option" data-opt="${i}">
        <b>${this.esc(o.label)}</b><p>${this.esc(o.detail)}</p>
      </button>`).join('');
    this.el('modal-decision').classList.remove('hidden');
    this.el('dm-options').querySelectorAll('.dm-option').forEach(btn => {
      btn.addEventListener('click', () => {
        Engine.resolveDecision(parseInt(btn.dataset.opt, 10));
        this.el('modal-decision').classList.add('hidden');
        this.refresh();
      }, { once: true });
    });
  },

  showElectionResult() {
    const s = Engine.state;
    const r = s.electionResult;
    if (!r) return;
    delete s.electionResult;
    Engine.save();
    this.openSheet(`
      <div class="verdict win">
        <span class="verdict-icon">🗳</span>
        <h3>Re-Elected!</h3>
        <p class="verdict-share">${r.share}% of the vote</p>
        <p class="sheet-desc">The people have renewed your mandate. Term ${r.term} begins — the honeymoon will be shorter this time.</p>
        <button class="btn btn-gold btn-block" data-close-sheet>Back to Work</button>
      </div>`);
  },

  showGameOver() {
    const s = Engine.state;
    const go = s.gameOver;
    this.openSheet(`
      <div class="verdict lose">
        <span class="verdict-icon">${go.type === 'election' ? '🗳' : '🏛'}</span>
        <h3>${this.esc(go.title)}</h3>
        <p class="sheet-desc">${this.esc(go.body)}</p>
        <div class="legacy-stats final">
          <div><b>${(s.week / 52).toFixed(1)}</b><span>years served</span></div>
          <div><b>${s.achievements.length}</b><span>achievements</span></div>
          <div><b>${Engine.legacyScore()}</b><span>legacy score</span></div>
        </div>
        <button class="btn btn-gold btn-block" id="btn-gameover-new">Start a New Presidency</button>
      </div>`, true);
    const btn = this.el('btn-gameover-new');
    if (btn) btn.addEventListener('click', () => {
      Engine.clearSave();
      this.closeSheet();
      this.showScreen('screen-title');
      this.el('btn-continue').classList.add('hidden');
    });
  },

  /* ══════════ event binding ══════════ */
  bindTabEvents() {
    const root = this.el('tab-content');

    root.querySelectorAll('.tax-slider').forEach(sl => {
      const kind = sl.dataset.tax;
      sl.addEventListener('input', () => {
        this.el(`taxval-${kind}`).textContent = `${sl.value}%`;
      });
      sl.addEventListener('change', () => {
        Engine.setTax(kind, parseInt(sl.value, 10));
        this.refresh();
        this.toast(`${kind === 'income' ? 'Income' : kind === 'corporate' ? 'Corporate' : 'Sales'} tax set to ${Engine.state.taxes[kind]}%`);
      });
    });

    root.querySelectorAll('.policy-row').forEach(row =>
      row.addEventListener('click', () => this.openPolicySheet(row.dataset.policy)));

    root.querySelectorAll('.nation-row').forEach(row =>
      row.addEventListener('click', () => this.openNationSheet(row.dataset.nation)));

    const resign = this.el('btn-resign');
    if (resign) resign.addEventListener('click', () => {
      this.openSheet(`
        <h3 class="confirm-title">Resign the presidency?</h3>
        <p class="sheet-desc">Your save will be erased. History will record ${(Engine.state.week / 52).toFixed(1)} years in office.</p>
        <button class="btn btn-outline btn-block danger" id="btn-resign-confirm">Yes, Resign</button>
        <button class="btn btn-ghost btn-block" data-close-sheet>Stay in Office</button>`);
      this.el('btn-resign-confirm').addEventListener('click', () => {
        Engine.clearSave();
        this.closeSheet();
        this.showScreen('screen-title');
        this.el('btn-continue').classList.add('hidden');
      });
    });
  },

  bindSheetEvents() {
    const sheet = this.el('sheet-content');
    sheet.querySelectorAll('[data-close-sheet]').forEach(b =>
      b.addEventListener('click', () => this.closeSheet()));

    sheet.querySelectorAll('.diplo-btn:not(.disabled)').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Engine.doDiplomacy(btn.dataset.action, btn.dataset.nation);
        if (res.ok) {
          this.toast('Diplomatic action taken', 'good');
          this.openNationSheet(btn.dataset.nation);
          this.renderHud();
        } else {
          this.toast(this.esc(res.msg), 'bad');
        }
      });
    });

    sheet.querySelectorAll('[data-enact]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Engine.startPolicy(btn.dataset.enact);
        if (res.ok) {
          this.toast('Bill sent to parliament', 'good');
          this.closeSheet();
          this.refresh();
        } else this.toast(this.esc(res.msg), 'bad');
      });
    });
    sheet.querySelectorAll('[data-repeal]').forEach(btn => {
      btn.addEventListener('click', () => {
        Engine.repealPolicy(btn.dataset.repeal);
        this.closeSheet();
        this.refresh();
      });
    });
  },
};
