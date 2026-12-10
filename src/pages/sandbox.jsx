import { useEffect, useMemo, useRef, useState } from 'react';
import { compileFunction } from '../engine/parser';
import { useSimulation } from '../game/useSimulation';
import { EquationInput, GameLayout, PlayControls } from '../game/GameLayout';

const LEVEL = {
  start: { x: -5, y: 5 },
  target: { x: 5, y: -2 },
  zoom: 1,
  gravity: 0.0002,
  friction: 0.999,
  obstacles: [],
};
const BALL_GRAB_RADIUS = 0.6;
const TARGET_GRAB_RADIUS = 0.55;

const toNumber = (v) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0);

function SliderParam({ label, short, value, min, max, onChange, onBlur }) {
  return (
    <div className="p-4 bg-[#020617] rounded-lg border border-slate-800 relative">
      <span className="absolute -top-2 left-3 bg-[#0f172a] px-2 text-[10px] text-blue-400 font-bold uppercase">{label}</span>
      <div className="flex items-center gap-3 mt-3">
        <input type="range" min={min} max={max} step="0.01" value={toNumber(value)} onChange={(e) => onChange(e.target.value)} aria-label={label} className="flex-1 h-1 bg-slate-800 accent-blue-500 cursor-pointer" />
        <div className="flex items-center bg-[#0f172a] border border-slate-700 rounded-md overflow-hidden focus-within:border-blue-500 transition-colors">
          <span className="text-[10px] text-slate-500 font-bold pl-2 pr-1 select-none">{short}=</span>
          <input type="number" step="0.01" value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} aria-label={`${label} değeri`} className="w-16 bg-transparent text-blue-400 font-bold text-xs py-1 outline-none text-center [&::-webkit-inner-spin-button]:appearance-none" />
        </div>
      </div>
    </div>
  );
}

export default function Sandbox() {
  const [params, setParams] = useState({ a: 0.5, b: 0 });
  const [inputMode, setInputMode] = useState('slider');
  const [funcText, setFuncText] = useState('x^2');
  const [autoRestart, setAutoRestart] = useState(false);
  const [sandboxMsg, setSandboxMsg] = useState('');
  const [viewChanged, setViewChanged] = useState(false);
  const msgTimeout = useRef(null);
  const dragging = useRef(null); // 'ball' | 'target' | 'canvas' | null
  const dragStart = useRef({ x: 0, y: 0 });

  const a = toNumber(params.a);
  const b = toNumber(params.b);
  const compiled = useMemo(() => compileFunction(funcText), [funcText]);
  const fn = useMemo(() => (inputMode === 'slider' ? (x) => a * x + b : compiled.fn), [inputMode, a, b, compiled]);

  const sim = useSimulation({
    level: LEVEL,
    fn,
    lineColor: inputMode === 'text' ? '#a855f7' : '#3b82f6',
    autoRestart,
    onStart: () => setSandboxMsg(''),
    onWin: () => {
      setSandboxMsg('PORTALA GİRDİ!');
      clearTimeout(msgTimeout.current);
      msgTimeout.current = setTimeout(() => setSandboxMsg(''), 2000);
      sim.reset();
    },
  });
  const { isPlaying, toWorld, viewRef, ballRef, targetRef, placeBall, placeTarget, canvasRef } = sim;

  useEffect(() => () => clearTimeout(msgTimeout.current), []);

  // Fare canvas dışında bırakılsa da sürükleme bitsin.
  useEffect(() => {
    const stop = () => { dragging.current = null; };
    window.addEventListener('mouseup', stop);
    return () => window.removeEventListener('mouseup', stop);
  }, []);

  const hitTest = (p) => ({
    ball: Math.hypot(p.x - ballRef.current.x, p.y - ballRef.current.y) < BALL_GRAB_RADIUS,
    target: Math.hypot(p.x - targetRef.current.x, p.y - targetRef.current.y) < TARGET_GRAB_RADIUS,
  });

  const onMouseDown = (e) => {
    const p = toWorld(e.clientX, e.clientY);
    if (!isPlaying) {
      const hit = hitTest(p);
      if (hit.ball) { dragging.current = 'ball'; return; }
      if (hit.target) { dragging.current = 'target'; return; }
    }
    dragging.current = 'canvas';
    dragStart.current = { x: p.sx - viewRef.current.pan.x, y: p.sy - viewRef.current.pan.y };
  };

  const onMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const p = toWorld(e.clientX, e.clientY);
    const drag = dragging.current;

    if (drag === 'ball' || drag === 'target') canvas.style.cursor = 'grabbing';
    else if (drag === 'canvas') canvas.style.cursor = 'move';
    else if (isPlaying) canvas.style.cursor = 'crosshair';
    else canvas.style.cursor = 'grab';

    if (drag === 'ball' && !isPlaying) placeBall(p);
    else if (drag === 'target' && !isPlaying) placeTarget(p);
    else if (drag === 'canvas') {
      viewRef.current.pan = { x: p.sx - dragStart.current.x, y: p.sy - dragStart.current.y };
      setViewChanged(true);
    }
  };

  const onWheel = (e) => {
    const view = viewRef.current;
    view.zoom = e.deltaY < 0 ? Math.min(view.zoom + 0.1, 3) : Math.max(view.zoom - 0.1, 0.3);
    setViewChanged(true);
  };

  const resetView = () => {
    viewRef.current.pan = { x: 0, y: 0 };
    viewRef.current.zoom = LEVEL.zoom;
    setViewChanged(false);
  };

  const setParam = (key, value) => setParams((prev) => ({ ...prev, [key]: value }));
  // Kutu boş veya "-" bırakılırsa 0'a dön (Self-Healing Input).
  const healParam = (key) => {
    if (!Number.isFinite(parseFloat(params[key]))) setParam(key, 0);
  };

  const modeButton = (mode, label, active) => (
    <button
      onClick={() => setInputMode(mode)}
      className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded transition-colors ${
        inputMode === mode ? active : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
      }`}
    >
      {label}
    </button>
  );

  const sidebar = (
    <>
      <div className="space-y-6">
        <div className="flex gap-2 p-1 bg-[#020617] rounded-lg border border-slate-800">
          {modeButton('slider', 'Sürükleme', 'bg-blue-600 text-white shadow-lg shadow-blue-500/20')}
          {modeButton('text', 'Yazma', 'bg-purple-600 text-white shadow-lg shadow-purple-500/20')}
        </div>

        {inputMode === 'slider' ? (
          <>
            <SliderParam label="Eğim (A)" short="A" value={params.a} min={-5} max={5} onChange={(v) => setParam('a', v)} onBlur={() => healParam('a')} />
            <SliderParam label="Y-Keseni (B)" short="B" value={params.b} min={-8} max={8} onChange={(v) => setParam('b', v)} onBlur={() => healParam('b')} />
          </>
        ) : (
          <EquationInput value={funcText} onChange={setFuncText} placeholder="Örn: x^2 - 2x + 1" error={compiled.error}>
            * Üs almak için <strong className="text-slate-300">^</strong> kullanabilirsin (Örn: <strong className="text-purple-300">x^2</strong>).<br />
            * Çarpma otomatiktir (Örn: <strong className="text-purple-300">2x</strong> = 2·x).<br />
            * Kullanılabilir: <strong className="text-purple-300">sin cos tan sqrt abs log exp pi e</strong>
          </EquationInput>
        )}
      </div>
      <PlayControls sim={sim} autoRestart={autoRestart} setAutoRestart={setAutoRestart} />
    </>
  );

  const footer = (
    <>
      <div className="text-[10px] text-slate-600 italic mb-2">Asukam da Asukam demiş Mevlana.</div>
      <button
        onClick={() => window.alert('İnanmıyorsan ana menüden sağ üstteki tuşa bas!')}
        className="w-fit text-[9px] text-purple-600 hover:text-purple-400 font-black tracking-widest uppercase transition-colors"
      >
        BANA İNANMIYOR MUSUN?
      </button>
    </>
  );

  const overlay = (
    <>
      {viewChanged && (
        <button
          onClick={resetView}
          className="absolute bottom-6 left-6 px-4 py-3 bg-[#0f172a]/80 backdrop-blur-md border border-emerald-500 text-emerald-400 rounded-lg hover:bg-emerald-600 hover:text-white transition-all shadow-[0_0_15px_rgba(16,185,129,0.2)] font-bold tracking-widest z-10 flex items-center gap-2"
        >
          <span className="text-xl leading-none">⌖</span> MERKEZE DÖN
        </button>
      )}
      {sandboxMsg && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-purple-500 text-white px-8 py-3 rounded-full font-black animate-bounce shadow-xl shadow-purple-500/20 z-10 text-center whitespace-nowrap">
          {sandboxMsg}
        </div>
      )}
    </>
  );

  const equationLabel =
    inputMode === 'slider'
      ? `y = ${a.toFixed(2)}x ${b >= 0 ? `+ ${b.toFixed(2)}` : `- ${Math.abs(b).toFixed(2)}`}`
      : `y = ${funcText || '0'}`;

  return (
    <GameLayout
      subtitle="SANDBOX MODU"
      sidebar={sidebar}
      footer={footer}
      sim={sim}
      canvasProps={{ onMouseDown, onMouseMove, onWheel }}
      overlay={overlay}
      equationLabel={equationLabel}
      equationColor={inputMode === 'slider' ? 'text-white' : 'text-purple-400'}
    />
  );
}
