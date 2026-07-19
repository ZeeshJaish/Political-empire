export default function Title({ onResume, onNew, hasSave }) {
  return (
    <div className="screen active screen-title">
      <div className="title-hero">
        <div className="seal">★</div>
        <h1 className="game-title">Executive<br />Order</h1>
        <p className="game-subtitle">A President Simulator</p>
      </div>
      <div className="title-actions">
        {hasSave && <button className="btn btn-gold" onClick={onResume}>Resume Presidency</button>}
        <button className="btn btn-outline" onClick={onNew}>New Presidency</button>
      </div>
      <p className="title-footnote">Campaign. Govern. Legislate. Negotiate. Survive re-election.</p>
    </div>
  );
}
