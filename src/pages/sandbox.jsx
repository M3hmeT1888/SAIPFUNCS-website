import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { compileFunction } from '../engine/parser';
import {
  EMPTY_LEVEL, deleteCustomLevel, hasUnsavedChanges, listCustomLevels, loadDraft, saveCustomLevel, saveDraft,
} from '../engine/customLevels';
import { useSimulation } from '../game/useSimulation';
import { EquationInput, GameLayout, PlayControls } from '../game/GameLayout';
import { EditorPanel } from '../game/EditorPanel';
import { MAX_OBSTACLES, createObstacleAt, hitTest, moveObstacle, resizeObstacle, snap } from '../game/editorGeometry';
import { BASE_UNIT_SIZE } from '../game/render';
import { MAX_ZOOM, MIN_ZOOM, pinchZoom } from '../game/view';

// Sandbox fiziği sabit (tasarım belgesi: yerçekimi/sürtünme ayarlanamaz).
const PHYSICS = { zoom: 1, gravity: 0.0002, friction: 0.999 };
const DEFAULT_OSC = { amplitude: 2, speed: 1 };
// Dar ekranda bu bölge görünecek kadar otomatik uzaklaşılır (geniş ekranda zoom 1 kalır).
const FIT_POINTS = [{ x: -6, y: 6 }, { x: 6, y: -3 }];
const CORNER_CURSOR = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize' };

const freshLevel = () => structuredClone({ ...EMPTY_LEVEL });
const isTyping = (el) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;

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
  // --- Ortak ---
  const [tab, setTab] = useState('design'); // 'design' | 'play'
  const [viewChanged, setViewChanged] = useState(false);

  // --- Tasarla ---
  const [design, setDesign] = useState(() => loadDraft() ?? freshLevel());
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [savedLevels, setSavedLevels] = useState(() => listCustomLevels());
  const [editorStatus, setEditorStatus] = useState(null); // { ok, text }

  // --- Dene ---
  const [params, setParams] = useState({ a: 0.5, b: 0 });
  const [inputMode, setInputMode] = useState('slider');
  const [funcText, setFuncText] = useState('x^2');
  const [autoRestart, setAutoRestart] = useState(false);
  const [sandboxMsg, setSandboxMsg] = useState('');

  const timeouts = useRef({});
  const dragRef = useRef(null);
  const pointers = useRef(new Map()); // Ekrandaki parmaklar (iki parmakla zoom için)
  const [touchMode, setTouchMode] = useState(false);
  const isDesign = tab === 'design';

  const a = toNumber(params.a);
  const b = toNumber(params.b);
  const compiled = useMemo(() => compileFunction(funcText), [funcText]);
  const fn = useMemo(() => (inputMode === 'slider' ? (x) => a * x + b : compiled.fn), [inputMode, a, b, compiled]);
  const level = useMemo(() => ({ ...design, ...PHYSICS }), [design]);

  const flash = (key, setter, text, ms) => {
    setter(text);
    clearTimeout(timeouts.current[key]);
    timeouts.current[key] = setTimeout(() => setter(typeof text === 'string' ? '' : null), ms);
  };

  const sim = useSimulation({
    level,
    fn,
    lineColor: inputMode === 'text' ? '#a855f7' : '#3b82f6',
    autoRestart,
    keyboard: !isDesign,
    editor: isDesign ? { selectedIndex, handleSize: touchMode ? 14 : 8 } : undefined,
    fitPoints: FIT_POINTS,
    onStart: () => setSandboxMsg(''),
    onWin: () => {
      flash('win', setSandboxMsg, 'PORTALA GİRDİ!', 2000);
      sim.reset();
    },
  });
  const { toWorld, viewRef, placeBall, placeTarget, canvasRef, reset } = sim;

  useEffect(() => {
    const t = timeouts.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  // Taslak her değişiklikte saklanır: sayfa yenilense de kaybolmaz.
  useEffect(() => { saveDraft(design); }, [design]);

  // Top ve portal tasarımla aynı yerde dursun.
  useEffect(() => { placeBall(design.start); }, [design.start, placeBall]);
  useEffect(() => { placeTarget(design.target); }, [design.target, placeTarget]);

  const switchTab = (next) => {
    if (next === tab) return;
    reset(); // Oyun durur, top başlangıca döner.
    placeBall(design.start);
    setTab(next);
  };

  // --- Tasarım işlemleri ---
  const updateObstacle = useCallback((index, updater) => {
    setDesign((d) => ({ ...d, obstacles: d.obstacles.map((o, i) => (i === index ? updater(o) : o)) }));
  }, []);

  const deleteSelected = useCallback(() => {
    if (selectedIndex == null) return;
    dragRef.current = null; // Silinen duvarın sürüklemesi, kayan indeksle başka duvarı bozmasın.
    setDesign((d) => ({ ...d, obstacles: d.obstacles.filter((_, i) => i !== selectedIndex) }));
    setSelectedIndex(null);
  }, [selectedIndex]);

  const addWall = () => {
    if (design.obstacles.length >= MAX_OBSTACLES) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const center = toWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
    setDesign((d) => ({ ...d, obstacles: [...d.obstacles, createObstacleAt(center)] }));
    setSelectedIndex(design.obstacles.length);
  };

  const toggleMoving = () => updateObstacle(selectedIndex, (o) => {
    if (o.oscillate) {
      const { oscillate: _removed, ...rest } = o;
      return rest;
    }
    return { ...o, oscillate: { ...DEFAULT_OSC } };
  });

  const changeOsc = (patch) => updateObstacle(selectedIndex, (o) => ({ ...o, oscillate: { ...o.oscillate, ...patch } }));

  const saveDesign = () => {
    const saved = saveCustomLevel(design);
    if (!saved) {
      flash('save', setEditorStatus, { ok: false, text: 'KAYDEDİLEMEDİ: tarayıcı kaydetmeye izin vermiyor (gizli sekme veya dolu hafıza).' }, 4000);
      return;
    }
    setDesign(saved);
    setSavedLevels(listCustomLevels());
    flash('save', setEditorStatus, { ok: true, text: 'KAYDEDİLDİ ✓' }, 2000);
  };

  // Kaydedilmemiş iş varsa, üzerine yazmadan önce sor.
  const confirmDiscard = () =>
    !hasUnsavedChanges(design, savedLevels) ||
    window.confirm('Kaydedilmemiş değişikliklerin kaybolacak. Devam edilsin mi?');

  const newDesign = () => {
    if (!confirmDiscard()) return;
    setDesign(freshLevel());
    setSelectedIndex(null);
  };

  const openDesign = (lvl) => {
    if (lvl.id === design.id || !confirmDiscard()) return;
    setDesign(structuredClone(lvl));
    setSelectedIndex(null);
    if (!isDesign) switchTab('design');
  };

  const removeDesign = (lvl) => {
    if (!window.confirm(`"${lvl.name}" silinsin mi?`)) return;
    deleteCustomLevel(lvl.id);
    setSavedLevels(listCustomLevels());
    // Açık olan bölüm silindiyse kaydedilmemiş taslak olarak kalır.
    if (lvl.id === design.id) setDesign(({ id: _id, ...rest }) => rest);
  };

  // Delete / Backspace: seçili duvarı sil (yazı yazarken değil).
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!isDesign || isTyping(e.target)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDesign, deleteSelected]);

  // --- Canvas: sürükleme, kaydırma, zoom (fare ve dokunma) ---
  const sceneForHit = () => ({ ball: design.start, target: design.target, obstacles: design.obstacles, selectedIndex });
  const unitPx = () => BASE_UNIT_SIZE * viewRef.current.zoom;
  const pointerDistance = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return; // Sağ/orta tık sürükleme başlatmasın.
    const touch = e.pointerType === 'touch';
    if (touch !== touchMode) setTouchMode(touch);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // İkinci parmak: süren sürüklemeyi bırak, iki parmakla zoom'a geç.
    if (pointers.current.size === 2) {
      dragRef.current = { kind: 'pinch', startDistance: pointerDistance(), startZoom: viewRef.current.zoom };
      return;
    }
    if (pointers.current.size > 2) return;

    const p = toWorld(e.clientX, e.clientY);
    let hit = { kind: 'none' };
    if (isDesign) {
      hit = hitTest(p, sceneForHit(), unitPx(), { touch });
      if (hit.kind === 'obstacle') setSelectedIndex(hit.index);
      else if (hit.kind === 'none') setSelectedIndex(null);
    }
    const original = hit.index != null ? design.obstacles[hit.index] : null;
    dragRef.current = { ...hit, from: p, original, pan: { ...viewRef.current.pan } };
  };

  const onPointerMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = toWorld(e.clientX, e.clientY);
    const drag = dragRef.current;

    if (!drag) {
      if (!isDesign) { canvas.style.cursor = 'grab'; return; }
      const hover = hitTest(p, sceneForHit(), unitPx());
      canvas.style.cursor =
        hover.kind === 'handle' ? CORNER_CURSOR[hover.corner] : { ball: 'grab', target: 'grab', obstacle: 'move', none: 'grab' }[hover.kind];
      return;
    }

    switch (drag.kind) {
      case 'pinch':
        if (pointers.current.size < 2) break;
        viewRef.current.zoom = pinchZoom(drag.startZoom, drag.startDistance, pointerDistance());
        viewRef.current.userAdjusted = true;
        setViewChanged(true);
        break;
      case 'ball':
        canvas.style.cursor = 'grabbing';
        setDesign((d) => ({ ...d, start: { x: snap(p.x), y: snap(p.y) } }));
        break;
      case 'target':
        canvas.style.cursor = 'grabbing';
        setDesign((d) => ({ ...d, target: { x: snap(p.x), y: snap(p.y) } }));
        break;
      case 'obstacle':
        updateObstacle(drag.index, () => moveObstacle(drag.original, p.x - drag.from.x, p.y - drag.from.y));
        break;
      case 'handle':
        updateObstacle(drag.index, () => resizeObstacle(drag.original, drag.corner, p));
        break;
      default:
        canvas.style.cursor = 'move';
        // Ekran pikseli farkıyla kaydır (dünya koordinatı pan'e bağlı olduğu için onu kullanma).
        viewRef.current.pan = { x: drag.pan.x + (p.sx - drag.from.sx), y: drag.pan.y + (p.sy - drag.from.sy) };
        viewRef.current.userAdjusted = true;
        setViewChanged(true);
    }
  };

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId);
    // İki parmaktan biri kalkınca kalan parmak yeni bir sürükleme başlatmasın.
    if (dragRef.current?.kind !== 'pinch' || pointers.current.size === 0) dragRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const onWheel = (e) => {
    const view = viewRef.current;
    view.zoom = e.deltaY < 0 ? Math.min(view.zoom + 0.1, MAX_ZOOM) : Math.max(view.zoom - 0.1, MIN_ZOOM);
    view.userAdjusted = true;
    setViewChanged(true);
  };

  const resetView = () => {
    viewRef.current.pan = { x: 0, y: 0 };
    viewRef.current.userAdjusted = false; // Zoom yeniden ekrana göre otomatik ayarlanır.
    setViewChanged(false);
  };

  const setParam = (key, value) => setParams((prev) => ({ ...prev, [key]: value }));
  // Kutu boş veya "-" bırakılırsa 0'a dön (Self-Healing Input).
  const healParam = (key) => {
    if (!Number.isFinite(parseFloat(params[key]))) setParam(key, 0);
  };

  const tabButton = (id, label, active) => (
    <button
      onClick={() => switchTab(id)}
      className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded transition-colors ${
        tab === id ? active : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
      }`}
    >
      {label}
    </button>
  );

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

  const playPanel = (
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

  const sidebar = (
    <>
      <div className="flex gap-2 p-1 bg-[#020617] rounded-lg border border-slate-800">
        {tabButton('design', 'Tasarla', 'bg-red-600 text-white shadow-lg shadow-red-500/20')}
        {tabButton('play', 'Dene', 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20')}
      </div>
      {isDesign ? (
        <EditorPanel
          design={design}
          selected={selectedIndex != null ? design.obstacles[selectedIndex] : null}
          savedLevels={savedLevels}
          status={editorStatus}
          onAddWall={addWall}
          onDelete={deleteSelected}
          onToggleMoving={toggleMoving}
          onOscChange={changeOsc}
          onNameChange={(name) => setDesign((d) => ({ ...d, name }))}
          onSave={saveDesign}
          onNew={newDesign}
          onOpen={openDesign}
          onRemove={removeDesign}
        />
      ) : (
        playPanel
      )}
    </>
  );

  const overlay = (
    <>
      {viewChanged && (
        <button
          onClick={resetView}
          className="absolute bottom-3 left-3 md:bottom-6 md:left-6 px-3 py-2 md:px-4 md:py-3 text-xs md:text-base bg-[#0f172a]/80 backdrop-blur-md border border-emerald-500 text-emerald-400 rounded-lg hover:bg-emerald-600 hover:text-white transition-all shadow-[0_0_15px_rgba(16,185,129,0.2)] font-bold tracking-widest z-10 flex items-center gap-2"
        >
          <span className="text-xl leading-none">⌖</span> MERKEZE DÖN
        </button>
      )}
      {sandboxMsg && (
        <div className="absolute top-14 md:top-20 left-1/2 -translate-x-1/2 bg-purple-500 text-white px-5 py-2 md:px-8 md:py-3 rounded-full font-black animate-bounce shadow-xl shadow-purple-500/20 z-10 text-center whitespace-nowrap">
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
      subtitle={isDesign ? `SANDBOX · TASARLA · ${design.name}` : `SANDBOX · DENE · ${design.name}`}
      sidebar={sidebar}
      sim={sim}
      canvasProps={{
        onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onWheel,
        style: { touchAction: 'none' },
      }}
      overlay={overlay}
      equationLabel={equationLabel}
      equationColor={inputMode === 'slider' ? 'text-white' : 'text-purple-400'}
    />
  );
}
