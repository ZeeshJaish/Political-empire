import { useState } from 'react';
import { useGame } from '../store.js';
import { SubTabs } from './shared.jsx';

export default function MediaTab() {
  const [sub, setSub] = useState('News Wire');
  return (
    <section>
      <SubTabs tabs={['News Wire', 'Public Pulse']} active={sub} onChange={setSub} />
      {sub === 'News Wire' ? <NewsFeed /> : <PulseFeed />}
    </section>
  );
}

function NewsFeed() {
  const engine = useGame();
  const s = engine.state;
  if (!s.news.length) return <p className="empty">A quiet week in the republic. It won't last.</p>;
  return (
    <div className="news-feed">
      <div className="ticker"><div className="ticker-inner">BREAKING · {s.news[0].text} ·&nbsp;</div></div>
      {s.news.map((n, i) => (
        <article key={`${n.week}-${i}`} className={`news-item tone-${n.tone}`}>
          <div className="ni-meta"><span className="ni-source">NATIONAL WIRE</span><span>{engine.fmtDate(n.week)}</span></div>
          <p>{n.text}</p>
        </article>
      ))}
    </div>
  );
}

const MOOD_EMOJI = { love: '🩵', like: '🙂', neutral: '😐', angry: '😤', despair: '🫠' };

function PulseFeed() {
  const engine = useGame();
  const s = engine.state;
  if (!s.pulse.length) return <p className="empty">The timeline is quiet. Enjoy it while it lasts.</p>;
  return (
    <div className="pulse-feed">
      <p className="hint">What the country is saying about you this week.</p>
      {s.pulse.map((p, i) => (
        <article key={`${p.week}-${i}`} className={`pulse-item mood-${p.sentiment}`}>
          <div className="pu-head">
            <span className="pu-avatar">{MOOD_EMOJI[p.sentiment] || '💬'}</span>
            <b>{p.name}</b>
            <span className="pu-handle">{p.handle}</span>
            <span className="pu-date">{engine.fmtDate(p.week)}</span>
          </div>
          <p className="pu-text">{p.text}</p>
          <div className="pu-meta">♥ {p.likes.toLocaleString()} · ↻ {Math.round(p.likes / 3).toLocaleString()}</div>
        </article>
      ))}
    </div>
  );
}
