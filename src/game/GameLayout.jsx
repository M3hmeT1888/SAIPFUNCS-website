// Tüm oyun ekranlarının ortak iskeleti: yan panel + canvas alanı.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function useResizableSidebar(initial = 320, min = 250, max = 800) {
  const [width, setWidth] = useState(initial);
  const resizing = useRef(false);

  useEffect(() => {
    const onMove = (e) => {
      if (!resizing.current) return;
      if (e.clientX > min && e.clientX < max) setWidth(e.clientX);
    };
    const onUp = () => {
      if (!resizing.current) return;
      resizing.current = false;
      document.body.style.cursor = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [min, max]);

  const startResize = () => {
    resizing.current = true;
    document.body.style.cursor = 'ew-resize';
  };
  return { width, startResize };
}

export function GameLayout({ subtitle, sidebar, footer, sim, canvasProps, overlay, equationLabel, equationColor = 'text-purple-400' }) {
  const navigate = useNavigate();
  const { width, startResize } = useResizableSidebar();

  return (
    // Telefonda (md altı): canvas üstte, panel altta. Masaüstünde: solda genişletilebilir panel.
    <div className="h-[100dvh] w-screen bg-[#020617] flex flex-col md:flex-row overflow-hidden font-mono text-slate-300">
      <aside
        style={{ '--sidebar-width': `${width}px` }}
        className="order-2 md:order-1 h-[45%] md:h-auto w-full md:w-[var(--sidebar-width)] bg-[#0f172a] border-t md:border-t-0 md:border-r border-blue-500/30 flex flex-col shadow-2xl z-20 relative shrink-0"
      >
        <div className="px-4 py-2 md:p-6 border-b border-blue-500/20 bg-blue-500/5 text-center">
          <h2 className="hidden md:block text-blue-500 font-black tracking-widest text-xl uppercase italic">SAİPFUNCS.CO</h2>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter opacity-80 md:mt-1 truncate">{subtitle}</p>
        </div>

        <div className="flex-1 p-4 md:p-6 space-y-5 md:space-y-8 overflow-y-auto overscroll-contain">{sidebar}</div>

        {footer && <div className="hidden md:flex p-4 border-t border-slate-800 flex-col relative">{footer}</div>}

        <div
          onMouseDown={startResize}
          className="hidden md:block absolute top-0 right-0 w-3 h-full cursor-ew-resize hover:bg-blue-500/30 transition-colors z-30"
          title="Paneli Genişlet/Daralt"
        />
      </aside>

      <main className="order-1 md:order-2 flex-1 min-h-0 relative bg-[#020617] overflow-hidden" ref={sim.containerRef}>
        <canvas ref={sim.canvasRef} className="absolute inset-0 w-full h-full cursor-crosshair" {...canvasProps} />

        <button
          onClick={() => navigate('/')}
          className="absolute top-3 right-3 md:top-6 md:right-6 px-4 py-1.5 md:px-6 md:py-2 text-sm md:text-base bg-[#0f172a] border border-blue-500 text-blue-400 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-lg font-bold tracking-widest z-10"
        >
          MENÜ
        </button>

        {overlay}

        <div className="absolute bottom-3 right-3 md:bottom-10 md:right-10 max-w-[90%] text-right pointer-events-none opacity-40">
          <p className={`text-lg md:text-4xl font-black italic break-all drop-shadow-[0_0_10px_rgba(168,85,247,0.3)] ${equationColor}`}>{equationLabel}</p>
        </div>
      </main>
    </div>
  );
}

export function EquationInput({ value, onChange, placeholder, error, children }) {
  return (
    <div className="p-4 bg-[#020617] rounded-lg border border-purple-500/30 relative">
      <span className="absolute -top-2 left-3 bg-[#0f172a] px-2 text-[10px] text-purple-400 font-bold uppercase tracking-widest">Denklem f(x)</span>

      <div
        className={`flex items-center bg-[#0f172a] border rounded-md overflow-hidden transition-colors mt-2 shadow-inner ${
          error ? 'border-rose-500' : 'border-slate-700 focus-within:border-purple-500'
        }`}
      >
        <span className="text-xs text-slate-500 font-bold pl-3 pr-2 select-none italic whitespace-nowrap shrink-0">y =</span>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Denklem"
          aria-invalid={Boolean(error)}
          enterKeyHint="go"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="off"
          className="w-full bg-transparent text-purple-400 font-black text-base md:text-sm py-3 md:py-4 outline-none tracking-wider"
        />
      </div>

      {error && <p className="text-[10px] text-rose-400 mt-2 leading-relaxed">⚠ {error}</p>}

      {children && <p className="text-[9px] text-slate-500 mt-3 italic leading-relaxed">{children}</p>}
    </div>
  );
}

export function PlayControls({ sim, autoRestart, setAutoRestart, startLabel = 'BAŞLAT' }) {
  const { isPlaying, isPaused, toggle, reset } = sim;
  return (
    // Telefonda panel kaysa da başlat butonu hep görünür kalsın (kaydırılan panelin doğrudan çocuğu olmalı).
    <div className="space-y-3 md:space-y-4 sticky bottom-0 z-10 -mx-4 -mb-4 px-4 py-3 bg-[#0f172a] border-t border-slate-800 md:static md:m-0 md:p-0 md:bg-transparent md:border-0">
      <div className="flex gap-3">
        <button
          onClick={toggle}
          className={`flex-1 py-3 md:py-4 rounded-md font-black border-2 tracking-widest transition-all shadow-xl active:scale-95 ${
            isPlaying
              ? 'bg-amber-500 text-slate-900 border-amber-400 shadow-amber-500/20'
              : isPaused
                ? 'bg-emerald-500 text-slate-900 border-emerald-400 shadow-emerald-500/20'
                : 'bg-blue-600 text-white border-blue-400 hover:bg-blue-500 shadow-blue-500/20'
          }`}
        >
          {isPlaying ? 'DURAKLAT' : isPaused ? 'DEVAM ET' : startLabel}
        </button>
        {(isPlaying || isPaused) && (
          <button
            onClick={reset}
            title="Başa Dön"
            aria-label="Başa Dön"
            className="px-4 py-3 md:py-4 bg-rose-600 border-2 border-rose-400 text-white font-bold rounded-md hover:bg-rose-500 transition-all shadow-lg shadow-rose-600/20"
          >
            ⏹
          </button>
        )}
      </div>
      <div className="flex items-center justify-between p-3 bg-blue-500/5 border border-blue-500/20 rounded-lg">
        <span className="text-[10px] font-bold text-blue-400 italic">OTOMATİK TEKRAR</span>
        <button
          onClick={() => setAutoRestart(!autoRestart)}
          role="switch"
          aria-checked={autoRestart}
          aria-label="Otomatik tekrar"
          className={`w-10 h-5 rounded-full p-1 transition-all ${autoRestart ? 'bg-blue-600' : 'bg-slate-800'}`}
        >
          <div className={`w-3 h-3 bg-white rounded-full transform transition-transform ${autoRestart ? 'translate-x-5' : ''}`} />
        </button>
      </div>
    </div>
  );
}
