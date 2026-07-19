import { useState, useCallback, useEffect, useRef } from 'react';
import { useGame, commit, pushToast } from '../store.js';
import { TERM_WEEKS } from '../game/engine.js';
import { EVENTS } from '../game/data/events.js';
import OfficeTab from './OfficeTab.jsx';
import NationTab from './NationTab.jsx';
import WorldTab from './WorldTab.jsx';
import MediaTab from './MediaTab.jsx';
import YouTab from './YouTab.jsx';
import { NationSheet, PolicySheet, ElectionSheet, GameOverSheet, ConfirmSheet } from './Sheets.jsx';

const TABS = [
  { id: 'office', label: 'Office', icon: '◈' },
  { id: 'nation', label: 'Nation', icon: '▤' },
  { id: 'world', label: 'World', icon: '◍' },
  { id: 'media', label: 'Media', icon: '≣' },
  { id: 'you', label: 'You', icon: '✦' },
];

export default function GameShell({ onExit }) {
  const engine = useGame();
  const s = engine.state;
  const [tab, setTab] = useState('office');
  const [sheet, setSheet] = useState(null); // {type, ...props}
  const [advancing, setAdvancing] = useState(false);
  const contentRef = useRef(null);

  const openSheet = useCallback(x => setSheet(x), []);
  const closeSheet = useCallback(() => setSheet(null), []);

  const switchTab = id => {
    setTab(id);
    if (id === 'media') { s.unreadNews = 0; engine.save(); }
    commit();
    contentRef.current?.scrollTo?.(0, 0);
    window.scrollTo(0, 0);
  };

  /* surface post-week outcomes */
  useEffect(() => {
    if (s.gameOver && sheet?.type !== 'gameover') setSheet({ type: 'gameover' });
    else if (s.electionResult && sheet?.type !== 'election') setSheet({ type: 'election' });
  }, [s.gameOver, s.electionResult]); // eslint-disable-line react-hooks/exhaustive-deps

  const advance = () => {
    if (advancing || s.gameOver || s.pendingDecision) return;
    setAdvancing(true);
    setTimeout(() => {
      const report = engine.advanceWeek();
      setAdvancing(false);
      commit();
      report?.items.forEach(item => pushToast(`${item.icon} ${item.text}`, 'good'));
    }, 240);
  };

  const c = engine.countryDef(s.country);
  const yr = Math.floor(s.week / 52) + 1;
  const wkInYear = (s.week % 52) + 1;
  const apCls = s.approval >= 55 ? 'good' : s.approval >= 35 ? 'warn' : 'bad';
  const pendingEvent = s.pendingDecision ? EVENTS.find(e => e.id === s.pendingDecision) : null;

  return (
    <div className="screen active screen-game">
      <header className="game-header">
        <div className="gh-left">
          <span className="hud-flag">{c.flag}</span>
          <div className="gh-titles">
            <span className="hud-country">{c.name}</span>
            <span className="hud-date">{engine.fmtDate(s.week)}</span>
          </div>
        </div>
        <div className="gh-right">
          <div className="pc-pill" title="Political capital">
            <span className="ap-label">Capital</span>
            <span className="pc-value">⚡{Math.round(s.pc)}</span>
          </div>
          <div className={`approval-pill ${apCls}`}>
            <span className="ap-label">Approval</span>
            <span className="ap-value">{Math.round(s.approval)}%</span>
          </div>
        </div>
      </header>

      <main className="tab-content" ref={contentRef}>
        {tab === 'office' && <OfficeTab openSheet={openSheet} />}
        {tab === 'nation' && <NationTab openSheet={openSheet} />}
        {tab === 'world' && <WorldTab openSheet={openSheet} />}
        {tab === 'media' && <MediaTab />}
        {tab === 'you' && <YouTab openSheet={openSheet} onExit={onExit} />}
      </main>

      <button className={`advance-btn ${advancing ? 'working' : ''}`} onClick={advance}>
        <span className="adv-main">{s.pendingDecision ? 'Decision Required' : 'End Week'}</span>
        <span className="adv-sub">Week {wkInYear} · Year {yr} · Term {s.term}</span>
      </button>

      <nav className="tab-bar">
        {TABS.map(t => (
          <button key={t.id} className={`tab-btn ${tab === t.id ? 'active' : ''}`} onClick={() => switchTab(t.id)}>
            <span className="tb-icon">{t.icon}</span>
            <span>{t.label}</span>
            {t.id === 'media' && s.unreadNews > 0 && tab !== 'media' && <span className="news-dot" />}
          </button>
        ))}
      </nav>

      {pendingEvent && !s.gameOver && <DecisionModal event={pendingEvent} />}

      {sheet && (
        <div
          className="modal-backdrop"
          onClick={e => { if (e.target === e.currentTarget && sheet.type !== 'gameover' && sheet.type !== 'election') closeSheet(); }}
        >
          <div className="modal sheet-modal">
            {sheet.type === 'nation' && <NationSheet nationId={sheet.nationId} close={closeSheet} />}
            {sheet.type === 'policy' && <PolicySheet policyId={sheet.policyId} close={closeSheet} />}
            {sheet.type === 'election' && <ElectionSheet close={closeSheet} />}
            {sheet.type === 'gameover' && <GameOverSheet onExit={onExit} />}
            {sheet.type === 'confirm' && <ConfirmSheet {...sheet} close={closeSheet} />}
          </div>
        </div>
      )}
    </div>
  );
}

function DecisionModal({ event }) {
  const engine = useGame();
  const s = engine.state;
  const advice = s.pendingAdvice;
  const body = engine.fill(event.body)
    .replace(/\{ministerRole\}/g, s.pendingMinisterRole || 'minister');

  return (
    <div className="modal-backdrop">
      <div className="modal decision-modal">
        <div className="dm-classified">Presidential Daily Brief · {event.tag}</div>
        <h3 id="dm-title">{event.title}</h3>
        <p id="dm-body">{body}</p>
        {advice && (
          <div className="advice-box">
            <span className="advice-icon">{advice.icon}</span>
            <div>
              <b>{advice.name} · {advice.role}</b>
              <p>“{advice.text}”</p>
            </div>
          </div>
        )}
        <div className="dm-options">
          {event.options.map((o, i) => (
            <button
              key={i}
              className={`dm-option ${advice?.optIndex === i ? 'advised' : ''}`}
              onClick={() => { engine.resolveDecision(i); commit(); }}
            >
              <b>{o.label}{advice?.optIndex === i && <span className="advised-tag">cabinet pick</span>}</b>
              <p>{o.detail}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
