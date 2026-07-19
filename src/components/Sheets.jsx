import { useGame, commit, pushToast } from '../store.js';
import { DIPLO_ACTIONS } from '../game/data/misc.js';
import { fmtMoney, FxChips } from './shared.jsx';

export function NationSheet({ nationId, close }) {
  const engine = useGame();
  const s = engine.state;
  const w = engine.worldDef(nationId);
  const r = Math.round(s.relations[nationId]);
  const st = engine.diploStatus(nationId);
  const trade = engine.tradeVolume(nationId);

  return (
    <>
      <div className="sheet-nation-head">
        <span className="sn-flag">{w.flag}</span>
        <div>
          <h3>{w.name}</h3>
          <p className="sn-sub">
            <span className={`nr-status s-${st.cls}`}>{st.label}</span>
            · Relations {r}/100 · Power {w.power}
          </p>
        </div>
      </div>
      <div className="rel-track big"><div className={`rel-fill rel-${st.cls}`} style={{ width: `${r}%` }} /></div>
      <p className="sn-trade">
        Bilateral trade: <b>{trade > 0 ? `${fmtMoney(trade)}/yr` : 'halted'}</b>
        {s.tradeDeals.includes(nationId) && ' · trade deal in force 📦'}
        {s.allies.includes(nationId) && ' · defense pact 🛡'}
      </p>
      <div className="diplo-list">
        {DIPLO_ACTIONS.map(a => {
          const key = `${a.id}:${nationId}`;
          const cdUntil = s.diploCooldowns[key];
          const onCd = a.cooldown && cdUntil && s.week < cdUntil;
          let label = a.name, disabled = false, sub = a.desc;
          if (a.id === 'sanction' && s.sanctions.includes(nationId)) { label = 'Lift Sanctions'; sub = 'End the embargo, thaw relations slightly.'; }
          if (a.id === 'trade' && s.tradeDeals.includes(nationId)) { disabled = true; sub = 'Trade deal already in force.'; }
          if (a.id === 'alliance' && s.allies.includes(nationId)) { disabled = true; sub = 'Already a formal ally.'; }
          if (onCd) { disabled = true; sub = `Available again in ${cdUntil - s.week} wk.`; }
          return (
            <button
              key={a.id}
              className={`diplo-btn ${disabled ? 'disabled' : ''}`}
              disabled={disabled}
              onClick={() => {
                const res = engine.doDiplomacy(a.id, nationId);
                pushToast(res.ok ? 'Diplomatic action taken' : res.msg, res.ok ? 'good' : 'bad');
                commit();
              }}
            >
              <span className="db-icon">{a.icon}</span>
              <div className="db-body">
                <b>{label}{a.cost > 0 && <i className="db-cost">{fmtMoney(a.cost)}</i>}</b>
                <p>{sub}</p>
              </div>
            </button>
          );
        })}
      </div>
      <button className="btn btn-outline btn-block" onClick={close}>Close</button>
    </>
  );
}

export function PolicySheet({ policyId, close }) {
  const engine = useGame();
  const s = engine.state;
  const p = engine.policyDef(policyId);
  const st = s.policies[policyId];
  const rec = s.voteRecords[policyId];
  const party = engine.partyDef(s.party);

  return (
    <>
      <div className="sheet-policy-head">
        <span className="sp-icon">{p.icon}</span>
        <div>
          <h3>{p.name}</h3>
          <p className="sn-sub">{p.cat} · leans {p.lean} · {p.weeks} weeks of debate</p>
        </div>
      </div>
      <p className="sheet-desc">{p.desc}</p>
      <div className="fx-row"><FxChips fx={p.fx} /></div>
      <div className="sheet-costs">
        <div><span className="st-label">Up-front</span><b>{fmtMoney(p.cost)}</b></div>
        <div><span className="st-label">{p.upkeep < 0 ? 'Saves / yr' : 'Upkeep / yr'}</span><b>{fmtMoney(Math.abs(p.upkeep))}</b></div>
        <div><span className="st-label">Party fit</span><b>{p.lean === party.lean ? 'Strong' : p.lean === 'center' || party.lean === 'center' ? 'Workable' : 'Hostile'}</b></div>
      </div>

      {!st && rec && !rec.passed && (
        <p className="sheet-status">✗ Defeated {rec.yes}–{rec.no} in week {rec.week}. You can reintroduce it.</p>
      )}

      {!st && (
        <button
          className="btn btn-gold btn-block"
          disabled={!engine.canAfford(p.cost)}
          onClick={() => {
            const res = engine.startPolicy(policyId);
            pushToast(res.ok ? 'Bill sent to the floor' : res.msg, res.ok ? 'good' : 'bad');
            commit();
            if (res.ok) close();
          }}
        >
          {engine.canAfford(p.cost)
            ? `Send to ${engine.countryDef(s.country).legislature} · ${fmtMoney(p.cost)}${s.treasury < p.cost && p.cost > 0 ? ' (borrowed)' : ''}`
            : 'Markets refuse to lend — pay down debt first'}
        </button>
      )}

      {st?.status === 'passing' && (
        <>
          <VoteForecast policyId={policyId} />
          <p className="sheet-status">🏛 In debate — vote in {st.weeksLeft} week{st.weeksLeft === 1 ? '' : 's'}.</p>
          <div className="whip-row">
            <button
              className="btn btn-outline whip-btn" disabled={st.whipped || s.pc < 20}
              onClick={() => { const r = engine.whipVotes(policyId); pushToast(r.ok ? 'Whips deployed (+9 forecast)' : r.msg, r.ok ? 'good' : 'bad'); commit(); }}
            >
              {st.whipped ? '✓ Whipped' : 'Whip Votes · ⚡20'}
            </button>
            <button
              className="btn btn-outline whip-btn" disabled={st.fastTracked || s.pc < 15}
              onClick={() => { const r = engine.fastTrack(policyId); pushToast(r.ok ? 'Debate fast-tracked' : r.msg, r.ok ? 'good' : 'bad'); commit(); }}
            >
              {st.fastTracked ? '✓ Fast-tracked' : 'Fast-track · ⚡15'}
            </button>
          </div>
          <button className="btn btn-ghost btn-block" onClick={() => { engine.repealPolicy(policyId); commit(); close(); }}>
            Withdraw the Bill
          </button>
        </>
      )}

      {st?.status === 'active' && (
        <>
          {rec && <p className="sheet-status">✓ Passed {rec.yes}–{rec.no}{rec.whipped ? ' (whipped)' : ''}. Upkeep {p.upkeep < 0 ? 'saves' : 'costs'} {fmtMoney(Math.abs(p.upkeep))}/yr.</p>}
          <button className="btn btn-outline btn-block danger" onClick={() => { engine.repealPolicy(policyId); commit(); close(); }}>
            Repeal (−3 approval)
          </button>
        </>
      )}

      <button className="btn btn-ghost btn-block" onClick={close}>Close</button>
    </>
  );
}

function VoteForecast({ policyId }) {
  const engine = useGame();
  const yes = Math.round(engine.voteForecast(policyId));
  const cls = yes >= 55 ? 'm-good' : yes > 47 ? 'm-warn' : 'm-bad';
  return (
    <div className="vote-forecast">
      <div className="meter-head"><span>Vote forecast</span><b>{yes}% aye</b></div>
      <div className="meter-track vote-track">
        <div className={`meter-fill ${cls}`} style={{ width: `${yes}%` }} />
        <span className="vote-mid" />
      </div>
      <p className="tax-note">Forecast = your seats + approval + the bill's politics ± the whims of the floor.</p>
    </div>
  );
}

export function ElectionSheet({ close }) {
  const engine = useGame();
  const s = engine.state;
  const r = s.electionResult;
  if (!r) return null;
  return (
    <div className="verdict win">
      <span className="verdict-icon">🗳</span>
      <h3>Re-Elected!</h3>
      <p className="verdict-share">{r.share}% of the vote · {r.seats}% of seats</p>
      {(r.kept.length > 0 || r.broken.length > 0) && (
        <div className="verdict-pledges">
          {r.kept.map(k => <p key={k} className="up">✓ Pledge kept: {k}</p>)}
          {r.broken.map(k => <p key={k} className="down">✗ Pledge broken: {k}</p>)}
        </div>
      )}
      <p className="sheet-desc">The people have renewed your mandate. Term {r.term} begins — the honeymoon will be shorter this time.</p>
      <button
        className="btn btn-gold btn-block"
        onClick={() => { s.electionResult = null; engine.save(); commit(); close(); }}
      >
        Back to Work
      </button>
    </div>
  );
}

export function GameOverSheet({ onExit }) {
  const engine = useGame();
  const s = engine.state;
  const go = s.gameOver;
  if (!go) return null;
  return (
    <div className="verdict lose">
      <span className="verdict-icon">{go.type === 'election' ? '🗳' : '🏛'}</span>
      <h3>{go.title}</h3>
      <p className="sheet-desc">{go.body}</p>
      {(go.kept?.length > 0 || go.broken?.length > 0) && (
        <div className="verdict-pledges">
          {go.kept?.map(k => <p key={k} className="up">✓ Pledge kept: {k}</p>)}
          {go.broken?.map(k => <p key={k} className="down">✗ Pledge broken: {k}</p>)}
        </div>
      )}
      <div className="legacy-stats final">
        <div><b>{(s.week / 52).toFixed(1)}</b><span>years served</span></div>
        <div><b>{s.billsPassed}</b><span>bills passed</span></div>
        <div><b>{engine.legacyScore()}</b><span>legacy score</span></div>
      </div>
      <button className="btn btn-gold btn-block" onClick={() => { engine.clearSave(); onExit(); }}>
        Start a New Presidency
      </button>
    </div>
  );
}

export function ConfirmSheet({ title, body, confirmLabel, danger, onConfirm, close }) {
  return (
    <>
      <h3 className="confirm-title">{title}</h3>
      <p className="sheet-desc">{body}</p>
      <button className={`btn btn-block ${danger ? 'btn-outline danger' : 'btn-gold'}`} onClick={() => { onConfirm(); close(); }}>
        {confirmLabel}
      </button>
      <button className="btn btn-ghost btn-block" onClick={close}>Cancel</button>
    </>
  );
}
