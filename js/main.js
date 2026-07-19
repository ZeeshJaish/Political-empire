/* ════════════════════════════════════════════════════════════
   Executive Order — main.js
   Boot, screen flow, advance-week loop.
   ════════════════════════════════════════════════════════════ */

(function () {
  const $ = id => document.getElementById(id);

  function enterGame() {
    UI.showScreen('screen-game');
    UI.currentTab = 'office';
    document.querySelectorAll('.tab-btn').forEach(b =>
      b.classList.toggle('active', b.dataset.tab === 'office'));
    UI.refresh();
    // Resuming into an unresolved state
    if (Engine.state.gameOver) UI.showGameOver();
    else if (Engine.state.pendingDecision) UI.showDecision();
  }

  /* ── title screen ── */
  if (Engine.hasSave()) $('btn-continue').classList.remove('hidden');

  $('btn-continue').addEventListener('click', () => {
    if (Engine.load()) enterGame();
    else {
      $('btn-continue').classList.add('hidden');
      UI.toast('Saved game could not be loaded', 'bad');
    }
  });

  $('btn-new-game').addEventListener('click', () => {
    UI.selectedCountry = null;
    UI.renderCountryList();
    UI.updateStartButton();
    UI.showScreen('screen-setup');
  });

  $('btn-setup-back').addEventListener('click', () => UI.showScreen('screen-title'));

  $('btn-start').addEventListener('click', () => {
    if (!UI.selectedCountry) return;
    const name = $('leader-name').value.trim() || 'Alex Carter';
    Engine.newGame(UI.selectedCountry, name);
    enterGame();
  });

  /* ── tabs ── */
  document.querySelectorAll('.tab-btn').forEach(btn =>
    btn.addEventListener('click', () => UI.switchTab(btn.dataset.tab)));

  /* ── advance week ── */
  let advancing = false;
  $('btn-advance').addEventListener('click', () => {
    const s = Engine.state;
    if (!s || advancing) return;
    if (s.gameOver) { UI.showGameOver(); return; }
    if (s.pendingDecision) { UI.showDecision(); return; }

    advancing = true;
    const btn = $('btn-advance');
    btn.classList.add('working');

    setTimeout(() => {
      const report = Engine.advanceWeek();
      btn.classList.remove('working');
      advancing = false;
      if (!report) return;
      UI.refresh();

      report.items.forEach(item => UI.toast(`${item.icon} ${UI.esc(item.text)}`, 'good'));

      if (Engine.state.gameOver) UI.showGameOver();
      else if (Engine.state.electionResult) UI.showElectionResult();
      else if (Engine.state.pendingDecision) UI.showDecision();
    }, 260);
  });

  /* ── sheet backdrop dismiss (not for decisions — those demand a choice) ── */
  $('modal-sheet').addEventListener('click', e => {
    if (e.target === $('modal-sheet') && !Engine.state?.gameOver) UI.closeSheet();
  });
})();
