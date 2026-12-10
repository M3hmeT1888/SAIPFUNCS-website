import { Routes, Route, Navigate } from 'react-router-dom';

import Home from './pages/home';
import Levels from './pages/levels';
import Sandbox from './pages/sandbox';
import InfiniteMode from './pages/infinitemode';
import LevelPage from './pages/LevelPage';
import Extra from './pages/extra';
import { LEVELS } from './game/levels';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/levels" element={<Levels />} />
      <Route path="/sandbox" element={<Sandbox />} />
      <Route path="/infinitemode" element={<InfiniteMode />} />
      {LEVELS.map((level) => (
        // key: bölümler arası geçişte sayfa sıfırdan kurulsun (denklem, top, kazanma durumu).
        <Route key={level.id} path={`/lvl${level.id}`} element={<LevelPage key={level.id} level={level} />} />
      ))}
      <Route path="/extra" element={<Extra />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
