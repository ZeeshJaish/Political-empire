import { useGame, getToasts } from '../store.js';

export default function Toasts() {
  useGame(); // subscribe to re-renders
  return (
    <div className="toast-wrap">
      {getToasts().map(t => (
        <div key={t.id} className={`toast show ${t.tone}`}>{t.text}</div>
      ))}
    </div>
  );
}
