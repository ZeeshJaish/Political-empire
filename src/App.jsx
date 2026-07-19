import { useState } from 'react';
import { useGame, commit } from './store.js';
import Title from './components/Title.jsx';
import Onboarding from './components/Onboarding.jsx';
import GameShell from './components/GameShell.jsx';
import Toasts from './components/Toasts.jsx';

export default function App() {
  const engine = useGame();
  const [screen, setScreen] = useState('title'); // title | onboarding | game

  const resume = () => {
    if (engine.load()) { setScreen('game'); commit(); }
  };
  const startNew = () => setScreen('onboarding');
  const onOath = setup => {
    engine.newGame(setup);
    setScreen('game');
    commit();
  };
  const toTitle = () => { setScreen('title'); commit(); };

  return (
    <>
      {screen === 'title' && <Title onResume={resume} onNew={startNew} hasSave={engine.hasSave()} />}
      {screen === 'onboarding' && <Onboarding onBack={toTitle} onOath={onOath} />}
      {screen === 'game' && engine.state && <GameShell onExit={toTitle} />}
      <Toasts />
    </>
  );
}
