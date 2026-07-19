import { useState } from 'react';
import { useGame, commit, pushToast } from '../store.js';
import { ACHIEVEMENTS, PLEDGES } from '../game/data/misc.js';
import { SubTabs } from './shared.jsx';

export default function YouTab({ openSheet, onExit }) {
  const [sub, setSub] = useState('Cabinet');
  return (
    <section>
      <LegacyHero />
      <SubTabs tabs={['Cabinet', 'Manifesto', 'Record']} active={sub} onChange={setSub} />
      {sub === 'Cabinet' && <CabinetPane openSheet={openSheet} />}
      {sub === 'Manifesto' && <ManifestoPane />}
      {sub === 'Record' && <RecordPane openSheet={openSheet} onExit={onExit} />}
    </section>
  );
}

function LegacyHero() {
  const engine = useGame();
  const s = engine.state;
  const c = engine.countryDef(s.country);
  const party = engine.partyDef(s.party);
  return (
    <div className="card legacy-hero">
      <p className="eyebrow">{c.title} of {c.name} · {party.icon} {party.name}</p>
      <h2 className="legacy-name">{s.leader}</h2>
      <div className="legacy-stats">
        <div><b>{(s.week / 52).toFixed(1)}</b><span>years served</span></div>
        <div><b>{s.term}</b><span>term</span></div>
        <div><b>{s.billsPassed}</b><span>bills passed</span></div>
        <div><b>{engine.legacyScore()}</b><span>legacy score</span></div>
      </div>
    </div>
  );
}

function CabinetPane({ openSheet }) {
  const engine = useGame();
  const s = engine.state;
  return (
    <div className="card">
      <h3 className="card-title">Your Cabinet</h3>
      <p className="hint">Competence shapes outcomes (finance → revenue, foreign → diplomacy). Reshuffle costs ⚡10 and a headline.</p>
      {s.ministers.map(m => (
        <div key={m.portfolio} className="minister-row">
          <span className="min-icon">{m.icon}</span>
          <div className="min-body">
            <b>{m.name}</b>
            <p>{m.role}</p>
            <div className="min-stats">
              <span>Competence {'●'.repeat(Math.round(m.competence / 2))}{'○'.repeat(5 - Math.round(m.competence / 2))}</span>
              <span>Loyalty {'●'.repeat(Math.round(m.loyalty / 2))}{'○'.repeat(5 - Math.round(m.loyalty / 2))}</span>
            </div>
          </div>
          <button
            className="min-reshuffle"
            onClick={() => openSheet({
              type: 'confirm',
              title: `Reshuffle ${m.role}?`,
              body: `${m.name} will be dismissed and a new appointee sworn in (random competence & loyalty). Costs ⚡10 political capital and −1 approval.`,
              confirmLabel: 'Reshuffle',
              onConfirm: () => {
                const res = engine.reshuffleMinister(m.portfolio);
                pushToast(res.ok ? 'Cabinet reshuffled' : res.msg, res.ok ? 'good' : 'bad');
                commit();
              },
            })}
          >
            ↻
          </button>
        </div>
      ))}
    </div>
  );
}

function ManifestoPane() {
  const engine = useGame();
  const s = engine.state;
  const ctx = engine.pledgeContext();
  return (
    <>
      <div className="card">
        <h3 className="card-title">Your Manifesto</h3>
        {s.pledges.map(pid => {
          const p = PLEDGES.find(x => x.id === pid);
          if (!p) return null;
          const onTrack = p.check(ctx);
          return (
            <div key={pid} className={`pledge-row ${onTrack ? 'kept' : 'broken'}`}>
              <span className="pl-icon">{p.icon}</span>
              <div><b>{p.name}</b><p>{p.target}</p></div>
              <span className={`pledge-badge ${onTrack ? 'ok' : 'no'}`}>{onTrack ? 'On track' : 'At risk'}</span>
            </div>
          );
        })}
      </div>
      {s.pledgeHistory.length > 0 && (
        <div className="card">
          <h3 className="card-title">Election Night Verdicts</h3>
          {s.pledgeHistory.map((h, i) => (
            <div key={i} className="verdict-history">
              <b>Term {h.term - 1 >= 1 ? h.term : h.term} election</b>
              {h.kept.map(k => <p key={k} className="up">✓ Kept: {k}</p>)}
              {h.broken.map(k => <p key={k} className="down">✗ Broken: {k}</p>)}
            </div>
          ))}
        </div>
      )}
      <div className="card">
        <h3 className="card-title">Achievements</h3>
        <div className="ach-list">
          {ACHIEVEMENTS.map(a => {
            const got = s.achievements.includes(a.id);
            return (
              <div key={a.id} className={`ach ${got ? 'got' : ''}`}>
                <span className="ach-star">{got ? '★' : '☆'}</span>
                <div><b>{a.name}</b><p>{a.desc}</p></div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function RecordPane({ openSheet, onExit }) {
  const engine = useGame();
  const s = engine.state;
  return (
    <>
      <div className="card">
        <h3 className="card-title">Presidential Record</h3>
        <div className="log-list">
          {s.log.length === 0 && <p className="empty">Your story starts now.</p>}
          {s.log.slice(0, 50).map((l, i) => (
            <div key={i} className="log-row">
              <span className="log-date">{engine.fmtDate(l.week)}</span>
              <p>{l.text}</p>
            </div>
          ))}
        </div>
      </div>
      <button
        className="btn btn-outline btn-block danger"
        onClick={() => openSheet({
          type: 'confirm',
          title: 'Resign the presidency?',
          body: `Your save will be erased. History will record ${(s.week / 52).toFixed(1)} years in office.`,
          confirmLabel: 'Yes, Resign',
          danger: true,
          onConfirm: () => { engine.clearSave(); onExit(); },
        })}
      >
        Resign & Start Over
      </button>
    </>
  );
}
