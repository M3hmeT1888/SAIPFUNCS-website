import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { compileFunction } from '../engine/parser';
import { useSimulation } from '../game/useSimulation';
import { EquationInput, GameLayout, PlayControls } from '../game/GameLayout';

const LEVEL = {
  start: { x: 0, y: 0 },
  target: { x: 0, y: 0 },
  zoom: 0.5,
  gravity: 0.0002,
  friction: 0.999,
  obstacles: [],
};
// Sonsuz modda sınır ekrana değil dünyaya göre: ±25 birim.
const WORLD_BOUNDS = { minX: -25, maxX: 25, minY: -25, maxY: 25 };

function randomPositions() {
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const tx = rand(-15, 15);
  const ty = rand(-15, 5);
  let bx = rand(-18, 18);
  const by = rand(ty + 4, 18);
  if (Math.abs(bx - tx) < 4) bx = bx > 0 ? bx - 6 : bx + 6;
  return { start: { x: bx, y: by }, target: { x: tx, y: ty } };
}

export default function InfiniteMode() {
  const [funcText, setFuncText] = useState('');
  const [score, setScore] = useState(0);
  const [autoRestart, setAutoRestart] = useState(false);
  const [winMsg, setWinMsg] = useState('');
  const { fn, error } = useMemo(() => compileFunction(funcText), [funcText]);
  const timeoutRef = useRef(null);
  // Bu turun konumları: kamera bunları ekrana sığdırır (telefonda da görünsün).
  const [round, setRound] = useState({ start: LEVEL.start, target: LEVEL.target });
  const fitPoints = useMemo(() => [round.start, round.target], [round]);

  const sim = useSimulation({
    level: LEVEL,
    fn,
    lineColor: '#a855f7',
    autoRestart,
    fixedBounds: WORLD_BOUNDS,
    fitPoints,
    fitCenter: true,
    onStart: () => setWinMsg(''),
    onWin: () => {
      setScore((s) => s + 1);
      setWinMsg('PORTALA GİRDİ!');
      timeoutRef.current = setTimeout(() => {
        setWinMsg('');
        newRound();
      }, 1500);
    },
  });
  const { placeBall, placeTarget, reset } = sim;

  const newRound = useCallback(() => {
    const { start, target } = randomPositions();
    reset();
    placeBall(start);
    placeTarget(target);
    setRound({ start, target });
    setFuncText('');
  }, [placeBall, placeTarget, reset]);

  useEffect(() => {
    newRound();
    // Sayfadan çıkınca bekleyen zamanlayıcıyı iptal et.
    return () => clearTimeout(timeoutRef.current);
  }, [newRound]);

  const sidebar = (
    <>
      <div className="space-y-6">
        {/* Telefonda yer kazanmak için skor bu kutu yerine üst başlıkta gösterilir. */}
        <div className="hidden md:flex flex-col items-center p-4 bg-[#020617] border border-blue-500/30 rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.1)]">
          <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mb-1">GÜNCEL SKOR</span>
          <span className="text-5xl font-black text-white">{score}</span>
        </div>
        <EquationInput value={funcText} onChange={setFuncText} placeholder="Denklemi girin..." error={error} />
      </div>
      <PlayControls sim={sim} autoRestart={autoRestart} setAutoRestart={setAutoRestart} />
    </>
  );

  const overlay = (
    <>
      <button
        onClick={newRound}
        className="absolute bottom-3 left-3 md:bottom-6 md:left-6 px-4 py-1.5 md:px-6 md:py-2 text-sm md:text-base bg-rose-600/20 border border-rose-500 text-rose-400 rounded-lg hover:bg-rose-600 hover:text-white transition-all shadow-lg font-bold tracking-widest z-10"
      >
        ZORU GEÇ
      </button>
      {winMsg && (
        <div className="absolute inset-0 bg-[#020617]/80 backdrop-blur-sm flex flex-col items-center justify-center z-50 p-4 text-center">
          <h2 className="text-3xl md:text-6xl font-black text-emerald-500 mb-4 animate-bounce drop-shadow-[0_0_20px_rgba(16,185,129,0.5)]">{winMsg}</h2>
          <p className="text-xs md:text-base text-slate-300 tracking-widest animate-pulse">YENİ KOORDİNATLAR HESAPLANIYOR...</p>
        </div>
      )}
    </>
  );

  return (
    <GameLayout subtitle={<>SONSUZ MOD<span className="md:hidden"> · SKOR {score}</span></>} sidebar={sidebar} sim={sim} overlay={overlay} equationLabel={`y = ${funcText || '0'}`} />
  );
}
