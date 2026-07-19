import { useState } from 'react';
import { COUNTRIES } from '../game/data/countries.js';
import { PARTIES, PLEDGES } from '../game/data/misc.js';
import { fmtMoney } from './shared.jsx';

const STEPS = ['Nation', 'Party', 'Manifesto', 'Oath'];

export default function Onboarding({ onBack, onOath }) {
  const [step, setStep] = useState(0);
  const [country, setCountry] = useState(null);
  const [party, setParty] = useState(null);
  const [pledges, setPledges] = useState([]);
  const [name, setName] = useState('');

  const c = COUNTRIES.find(x => x.id === country);
  const p = PARTIES.find(x => x.id === party);

  const togglePledge = id => {
    setPledges(prev => prev.includes(id)
      ? prev.filter(x => x !== id)
      : prev.length < 3 ? [...prev, id] : prev);
  };

  const canNext = [!!country, !!party, pledges.length === 3, true][step];

  return (
    <div className="screen active screen-setup">
      <header className="setup-header">
        <button className="back-btn" onClick={() => (step === 0 ? onBack() : setStep(step - 1))}>‹</button>
        <div>
          <h2>{['Choose Your Nation', 'Choose Your Party', 'Write Your Manifesto', 'Take the Oath'][step]}</h2>
          <div className="step-dots">
            {STEPS.map((s, i) => (
              <span key={s} className={`dot ${i === step ? 'on' : i < step ? 'done' : ''}`} />
            ))}
          </div>
        </div>
      </header>

      {step === 0 && (
        <>
          <p className="setup-hint">Every nation starts with its real-world economy, alliances and headaches.</p>
          <div className="country-list">
            {COUNTRIES.map(x => (
              <button key={x.id} className={`country-card ${country === x.id ? 'selected' : ''}`} onClick={() => setCountry(x.id)}>
                <div className="cc-top">
                  <span className="cc-flag">{x.flag}</span>
                  <div className="cc-names">
                    <span className="cc-name">{x.name}</span>
                    <span className={`cc-diff diff-${x.difficulty.toLowerCase().replace(/ /g, '-')}`}>{x.difficulty}</span>
                  </div>
                </div>
                <p className="cc-blurb">{x.blurb}</p>
                <div className="cc-stats">
                  <span>GDP {fmtMoney(x.gdp)}</span>
                  <span>Growth {x.growth}%</span>
                  <span>Seats {x.seats}%</span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <p className="setup-hint">
            Your party shapes how {c ? c.legislature : 'the legislature'} votes on your bills — and how your base reacts when you stray.
          </p>
          <div className="country-list">
            {PARTIES.map(x => (
              <button key={x.id} className={`country-card ${party === x.id ? 'selected' : ''}`} onClick={() => setParty(x.id)}>
                <div className="cc-top">
                  <span className="cc-flag">{x.icon}</span>
                  <div className="cc-names">
                    <span className="cc-name">{x.name}</span>
                    <span className="cc-diff diff-balanced">{x.fx}</span>
                  </div>
                </div>
                <p className="cc-blurb">{x.desc}</p>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <p className="setup-hint">
            Pick <b>3 pledges</b>. Voters will judge each one at the election — kept pledges win votes, broken ones cost more.
            <span className="pledge-count"> {pledges.length}/3 chosen</span>
          </p>
          <div className="pledge-list">
            {PLEDGES.map(x => {
              const on = pledges.includes(x.id);
              const full = pledges.length >= 3 && !on;
              return (
                <button key={x.id} className={`pledge-card ${on ? 'selected' : ''} ${full ? 'dimmed' : ''}`} onClick={() => togglePledge(x.id)}>
                  <span className="pl-icon">{x.icon}</span>
                  <div>
                    <b>{x.name}</b>
                    <p>{x.target}</p>
                  </div>
                  <span className="pl-check">{on ? '✓' : ''}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <div className="oath-card">
            <div className="oath-flag">{c?.flag}</div>
            <p className="oath-line">You are about to become</p>
            <p className="oath-title">{c?.title} of {c?.name}</p>
            <p className="oath-line">leading the <b>{p?.name}</b> {p?.icon}</p>
            <div className="oath-pledges">
              {pledges.map(id => {
                const pl = PLEDGES.find(x => x.id === id);
                return <span key={id} className="chip chip-passing">{pl.icon} {pl.name}</span>;
              })}
            </div>
          </div>
          <div className="setup-name">
            <label htmlFor="leader-name">Your name, {c ? c.title : 'President'}…</label>
            <input
              id="leader-name" type="text" maxLength={24} placeholder="e.g. Alex Carter"
              autoComplete="off" value={name} onChange={e => setName(e.target.value)}
            />
          </div>
        </>
      )}

      <button
        className="btn btn-gold btn-block"
        disabled={!canNext}
        onClick={() => {
          if (step < 3) setStep(step + 1);
          else onOath({ countryId: country, leaderName: name.trim() || 'Alex Carter', partyId: party, pledgeIds: pledges });
        }}
      >
        {step < 3 ? 'Continue' : 'Take the Oath of Office'}
      </button>
    </div>
  );
}
