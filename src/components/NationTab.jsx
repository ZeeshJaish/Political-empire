import { useState } from 'react';
import { useGame, commit, pushToast } from '../store.js';
import { POLICIES, POLICY_CATS } from '../game/data/policies.js';
import { DEPARTMENTS } from '../game/data/misc.js';
import { fmtMoney, SubTabs } from './shared.jsx';

export default function NationTab({ openSheet }) {
  const [sub, setSub] = useState('Budget');
  return (
    <section>
      <SubTabs tabs={['Budget', 'Taxes', 'Agenda']} active={sub} onChange={setSub} />
      {sub === 'Budget' && <BudgetPane />}
      {sub === 'Taxes' && <TaxPane />}
      {sub === 'Agenda' && <AgendaPane openSheet={openSheet} />}
    </section>
  );
}

function BudgetSummary() {
  const engine = useGame();
  const s = engine.state;
  const rev = engine.yearlyRevenue();
  const spend = engine.yearlySpending();
  const bal = rev - spend;
  const debtRatio = (s.debt / s.gdp) * 100;
  return (
    <div className="card">
      <h3 className="card-title">National Budget</h3>
      <div className="budget-grid">
        <div><span className="st-label">Revenue / yr</span><b className="up">{fmtMoney(rev)}</b></div>
        <div><span className="st-label">Spending / yr</span><b>{fmtMoney(spend)}</b></div>
        <div><span className="st-label">Balance / yr</span><b className={bal >= 0 ? 'up' : 'down'}>{bal >= 0 ? '+' : ''}{fmtMoney(bal)}</b></div>
        <div><span className="st-label">Debt / GDP</span><b className={debtRatio > 110 ? 'down' : ''}>{debtRatio.toFixed(0)}%</b></div>
      </div>
      <p className="hint">Deficits are borrowed automatically — until markets refuse at 160% debt/GDP. Interest compounds into spending.</p>
    </div>
  );
}

function BudgetPane() {
  const engine = useGame();
  const s = engine.state;
  return (
    <>
      <BudgetSummary />
      <div className="card">
        <h3 className="card-title">Department Funding</h3>
        <p className="hint">Each department's funding level (50–150% of baseline) shapes the nation week by week. Cuts save money and cost outcomes.</p>
        {DEPARTMENTS.map(d => {
          const lvl = s.budget[d.id] || 100;
          const cost = s.spendingBase * d.share * lvl / 100;
          return (
            <div className="dept-row" key={d.id}>
              <div className="tax-head">
                <span>{d.icon} {d.name}</span>
                <b className={lvl > 100 ? 'up' : lvl < 100 ? 'down' : ''}>{lvl}% · {fmtMoney(cost)}/yr</b>
              </div>
              <input
                type="range" className="tax-slider" min={50} max={150} step={5} value={lvl}
                onChange={e => { engine.setDeptBudget(d.id, Number(e.target.value)); commit(); }}
              />
              <p className="tax-note">{d.note}</p>
            </div>
          );
        })}
      </div>
    </>
  );
}

function TaxPane() {
  const engine = useGame();
  const s = engine.state;
  const rows = [
    ['income', 'Income Tax', 'Hits every paycheck. Hikes cost approval fast.'],
    ['corporate', 'Corporate Tax', 'Business investment — and growth — is sensitive to this one.'],
    ['sales', 'Sales / VAT', 'Broad and quiet, but regressive. Fuels inflation complaints.'],
  ];
  return (
    <>
      <BudgetSummary />
      <div className="card">
        <h3 className="card-title">Taxation</h3>
        {rows.map(([kind, label, note]) => (
          <div className="tax-row" key={kind}>
            <div className="tax-head"><span>{label}</span><b>{s.taxes[kind]}%</b></div>
            <input
              type="range" className="tax-slider" min={0} max={60} step={1} value={s.taxes[kind]}
              onChange={e => { engine.setTax(kind, Number(e.target.value)); commit(); }}
            />
            <p className="tax-note">{note}</p>
          </div>
        ))}
      </div>
    </>
  );
}

function AgendaPane({ openSheet }) {
  const engine = useGame();
  const s = engine.state;
  const [cat, setCat] = useState('All');
  const list = POLICIES.filter(p => cat === 'All' || p.cat === cat);
  const cats = POLICY_CATS.filter(x => x === 'All' || POLICIES.some(p => p.cat === x));

  return (
    <>
      <div className="card">
        <h3 className="card-title">Policy Agenda</h3>
        <p className="hint">
          Bills go to {engine.countryDef(s.country).legislature} and face a real vote. Whip votes (⚡20) or fast-track debate (⚡15) from the bill page.
        </p>
        <div className="cat-scroll">
          {cats.map(x => (
            <button key={x} className={`cat-chip ${cat === x ? 'on' : ''}`} onClick={() => setCat(x)}>{x}</button>
          ))}
        </div>
        <div className="policy-list">
          {list.map(p => {
            const st = s.policies[p.id];
            const rec = s.voteRecords[p.id];
            return (
              <button key={p.id} className={`policy-row ${st ? 'engaged' : ''}`} onClick={() => openSheet({ type: 'policy', policyId: p.id })}>
                <span className="pr-icon">{p.icon}</span>
                <div className="pr-body">
                  <div className="pr-title">
                    <b>{p.name}</b>
                    {st?.status === 'active' && <span className="chip chip-active">In force {rec ? `· ${rec.yes}–${rec.no}` : ''}</span>}
                    {st?.status === 'passing' && <span className="chip chip-passing">Vote in {st.weeksLeft} wk{st.whipped ? ' · whipped' : ''}</span>}
                    {!st && rec && !rec.passed && <span className="chip chip-failed">Defeated {rec.yes}–{rec.no}</span>}
                    {!st && !rec && <span className="chip">{fmtMoney(p.cost)}{p.upkeep ? ` · ${p.upkeep < 0 ? 'saves ' : ''}${fmtMoney(Math.abs(p.upkeep))}/yr` : ''}</span>}
                  </div>
                  <p className="pr-cat">{p.cat} · leans {p.lean}</p>
                </div>
                <span className="pr-chev">›</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
