import { useGame } from '../store.js';
import { TERM_WEEKS } from '../game/engine.js';
import { PLEDGES } from '../game/data/misc.js';
import { Sparkline, Meter, fmtMoney, fmtPct } from './shared.jsx';

export default function OfficeTab() {
  const engine = useGame();
  const s = engine.state;
  const c = engine.countryDef(s.country);
  const party = engine.partyDef(s.party);
  const bal = engine.weeklyBalance();
  const g = engine.effectiveGrowth();
  const weeksToElection = TERM_WEEKS - (s.week % TERM_WEEKS);
  const trend = s.approvalHistory.length > 4
    ? s.approval - s.approvalHistory[s.approvalHistory.length - 5] : 0;
  const ctx = engine.pledgeContext();

  return (
    <section className="office">
      <div className="card hero-card">
        <div className="hero-head">
          <div>
            <p className="eyebrow">{c.title} {s.leader} · {party.icon} {party.name}</p>
            <h2 className="hero-approval">{Math.round(s.approval)}<span className="hero-pct">%</span></h2>
            <p className="hero-sub">
              national approval{' '}
              {trend > 0.5 ? <span className="up">▲ {trend.toFixed(1)}</span>
                : trend < -0.5 ? <span className="down">▼ {Math.abs(trend).toFixed(1)}</span>
                : <span className="flat">— steady</span>}
            </p>
          </div>
          <div className="hero-seal">{c.flag}</div>
        </div>
        <Sparkline values={s.approvalHistory} />
      </div>

      <div className="stat-grid">
        <div className="stat"><span className="st-label">GDP Growth</span><b className={g >= 1.5 ? 'up' : g < 0 ? 'down' : ''}>{fmtPct(g)}</b></div>
        <div className="stat"><span className="st-label">Inflation</span><b className={s.inflation > 5 ? 'down' : ''}>{fmtPct(s.inflation)}</b></div>
        <div className="stat"><span className="st-label">Unemployment</span><b className={s.unemployment > 8 ? 'down' : ''}>{fmtPct(s.unemployment)}</b></div>
        <div className="stat"><span className="st-label">GDP</span><b>{fmtMoney(s.gdp)}</b></div>
        <div className="stat"><span className="st-label">Treasury</span><b>{fmtMoney(s.treasury)}</b></div>
        <div className="stat"><span className="st-label">Weekly Balance</span><b className={bal >= 0 ? 'up' : 'down'}>{bal >= 0 ? '+' : ''}{fmtMoney(bal)}</b></div>
      </div>

      <div className="card">
        <h3 className="card-title">{c.legislature}</h3>
        <div className="seats-bar">
          <div className="seats-gov" style={{ width: `${s.seats}%` }} />
        </div>
        <div className="seats-legend">
          <span><i className="dot-gov" /> {party.name} · {s.seats}%</span>
          <span>Opposition · {100 - s.seats}%</span>
        </div>
        <p className="hint">Bills need 50%+ on the floor. Your seats, your approval and the bill's politics decide the vote.</p>
      </div>

      <div className="card">
        <h3 className="card-title">Manifesto Tracker</h3>
        {s.pledges.map(pid => {
          const p = PLEDGES.find(x => x.id === pid);
          if (!p) return null;
          const onTrack = p.check(ctx);
          return (
            <div key={pid} className={`pledge-row ${onTrack ? 'kept' : 'broken'}`}>
              <span className="pl-icon">{p.icon}</span>
              <div>
                <b>{p.name}</b>
                <p>{p.target}</p>
              </div>
              <span className={`pledge-badge ${onTrack ? 'ok' : 'no'}`}>{onTrack ? 'On track' : 'At risk'}</span>
            </div>
          );
        })}
        <p className="hint">Judged on election night. Kept pledges add votes; broken ones cost more.</p>
      </div>

      <div className="card">
        <h3 className="card-title">State of the Nation</h3>
        <Meter label="Stability" value={s.stability} />
        <Meter label="Global Reputation" value={s.reputation} />
        <Meter label="Military Strength" value={s.military} max={120} />
      </div>

      <div className="card election-card">
        <div className="ec-row">
          <span className="ec-icon">🗳</span>
          <div>
            <b>Next election</b>
            <p>{weeksToElection} weeks away — voters remember the last year most.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
