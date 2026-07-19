import { useGame } from '../store.js';
import { WORLD } from '../game/data/countries.js';
import { fmtMoney } from './shared.jsx';

export default function WorldTab({ openSheet }) {
  const engine = useGame();
  const s = engine.state;
  const totalTrade = engine.totalTrade();
  const rows = WORLD
    .filter(w => w.id !== s.country)
    .sort((a, b) => s.relations[b.id] - s.relations[a.id]);

  return (
    <section>
      <div className="card world-summary">
        <div className="ws-item"><b>{s.allies.length}</b><span>Allies</span></div>
        <div className="ws-item"><b>{s.tradeDeals.length}</b><span>Trade deals</span></div>
        <div className="ws-item"><b>{s.sanctions.length}</b><span>Sanctions</span></div>
        <div className="ws-item"><b>{fmtMoney(totalTrade)}</b><span>Trade / yr</span></div>
      </div>
      <p className="hint world-hint">Tap a nation to negotiate — summits, aid, trade, alliances, sanctions. Trade volume feeds your growth.</p>
      <div className="nation-list">
        {rows.map(w => {
          const r = Math.round(s.relations[w.id]);
          const st = engine.diploStatus(w.id);
          const trade = engine.tradeVolume(w.id);
          return (
            <button key={w.id} className="nation-row" onClick={() => openSheet({ type: 'nation', nationId: w.id })}>
              <span className="nr-flag">{w.flag}</span>
              <div className="nr-body">
                <div className="nr-title">
                  <b>{w.name}</b>
                  <span className="nr-marks">
                    {s.allies.includes(w.id) && '🛡'}
                    {s.tradeDeals.includes(w.id) && '📦'}
                    {s.sanctions.includes(w.id) && '⛔'}
                  </span>
                </div>
                <div className="rel-track"><div className={`rel-fill rel-${st.cls}`} style={{ width: `${r}%` }} /></div>
                <p className="nr-trade">Trade {trade > 0 ? `${fmtMoney(trade)}/yr` : '— halted'}</p>
              </div>
              <div className="nr-right">
                <b>{r}</b>
                <span className={`nr-status s-${st.cls}`}>{st.label}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
