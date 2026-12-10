import { useNavigate } from 'react-router-dom';
import { getUnlockedLevel } from '../engine/progress';
import { LEVELS } from '../game/levels';

export default function Levels() {
  const navigate = useNavigate();
  const unlocked = getUnlockedLevel();

  return (
    <div className="min-h-[100dvh] bg-[#020617] p-4 md:p-8 font-mono text-slate-300">
      <button
        onClick={() => navigate('/')}
        className="mb-8 md:mb-12 py-2 text-blue-500 hover:text-white transition-colors hover:underline tracking-widest"
      >
        ← ANA MENÜ
      </button>

      <h2 className="text-3xl md:text-4xl font-black text-center mb-8 md:mb-12 uppercase italic tracking-widest">BÖLÜMLER</h2>

      <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-4 md:gap-6">
        {LEVELS.map((level) => {
          const isLocked = level.id > unlocked;
          return (
            <button
              key={level.id}
              disabled={isLocked}
              onClick={() => navigate(`/lvl${level.id}`)}
              aria-label={isLocked ? `Bölüm ${level.id} (kilitli)` : `Bölüm ${level.id}: ${level.name}`}
              className={`h-32 md:h-40 rounded-2xl border-2 flex flex-col items-center justify-center p-4 transition-all duration-300 relative group
                ${isLocked
                  ? 'border-slate-800/50 text-slate-800 bg-slate-900/20 cursor-not-allowed'
                  : 'border-emerald-500 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:scale-105'
                }
              `}
            >
              <span className="text-4xl font-black mb-2">{isLocked ? '🔒' : level.id}</span>
              {!isLocked && (
                <span className="text-[10px] font-bold text-center tracking-widest uppercase opacity-80 group-hover:text-slate-900 mt-2">
                  {level.name}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
