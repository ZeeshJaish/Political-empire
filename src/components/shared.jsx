/* Shared UI primitives & formatters */

export function fmtMoney(v) {
  const sign = v < 0 ? '−' : '';
  const a = Math.abs(v);
  if (a >= 1000) return `${sign}$${(a / 1000).toFixed(a >= 10000 ? 1 : 2)}T`;
  return `${sign}$${a.toFixed(a < 10 ? 1 : 0)}B`;
}
export function fmtPct(v, dp = 1) { return `${v.toFixed(dp)}%`; }

export function Sparkline({ values, w = 300, h = 56 }) {
  let vals = values.length < 2 ? [values[0] ?? 50, values[0] ?? 50] : values;
  const shown = vals.slice(-60);
  const min = Math.min(...shown), max = Math.max(...shown);
  const span = Math.max(max - min, 4);
  const lo = (min + max) / 2 - span / 2;
  const pts = shown.map((v, i) => {
    const x = (i / (shown.length - 1)) * w;
    const y = h - 6 - ((v - lo) / span) * (h - 12);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <polyline points={pts.join(' ')} fill="none" stroke="var(--gold)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <polygon points={`0,${h} ${pts.join(' ')} ${w},${h}`} fill="url(#sparkfill)" opacity="0.35" />
      <defs>
        <linearGradient id="sparkfill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--gold)" stopOpacity="0.5" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Meter({ label, value, max = 100 }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const cls = pct >= 60 ? 'm-good' : pct >= 35 ? 'm-warn' : 'm-bad';
  return (
    <div className="meter">
      <div className="meter-head"><span>{label}</span><b>{Math.round(value)}</b></div>
      <div className="meter-track"><div className={`meter-fill ${cls}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function FxChips({ fx }) {
  const nice = {
    approval: 'Approval', stability: 'Stability', reputation: 'Reputation',
    military: 'Military', growth: 'Growth', inflation: 'Inflation', unemployment: 'Unemployment',
  };
  const entries = Object.entries(fx || {});
  if (!entries.length) return <span className="fx-chip">Long-term effects</span>;
  return entries.map(([k, v]) => {
    const good = (k === 'unemployment' || k === 'inflation') ? v < 0 : v > 0;
    return (
      <span key={k} className={`fx-chip ${good ? 'fx-good' : 'fx-bad'}`}>
        {nice[k] || k} {v > 0 ? '+' : ''}{v}
      </span>
    );
  });
}

export function SubTabs({ tabs, active, onChange }) {
  return (
    <div className="subtabs">
      {tabs.map(t => (
        <button key={t} className={`subtab ${active === t ? 'active' : ''}`} onClick={() => onChange(t)}>
          {t}
        </button>
      ))}
    </div>
  );
}
