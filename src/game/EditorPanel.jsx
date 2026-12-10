// Sandbox "Tasarla" sekmesinin yan panel içeriği.
import { MAX_OBSTACLES } from './editorGeometry';

const sectionTitle = 'text-[10px] text-blue-400 font-bold uppercase tracking-widest';
const ghostButton =
  'py-2 text-[10px] font-bold uppercase tracking-widest rounded border transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

function RangeRow({ label, value, min, max, step, onChange }) {
  return (
    <label className="block">
      <div className="flex justify-between text-[10px] text-slate-400 font-bold uppercase tracking-widest">
        <span>{label}</span>
        <span className="text-red-300">{value}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={label}
        className="w-full h-1 mt-2 bg-slate-800 accent-red-500 cursor-pointer"
      />
    </label>
  );
}

export function EditorPanel({
  design, selected, savedLevels, status,
  onAddWall, onDelete, onToggleMoving, onOscChange, onNameChange, onSave, onNew, onOpen, onRemove,
}) {
  const wallCount = design.obstacles.length;
  const full = wallCount >= MAX_OBSTACLES;

  return (
    <div className="space-y-6">
      {/* Duvarlar */}
      <div className="p-4 bg-[#020617] rounded-lg border border-red-500/30 space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-red-400 font-bold uppercase tracking-widest">Duvarlar</span>
          <span data-testid="wall-count" className="text-[10px] text-slate-500 font-bold">{wallCount} / {MAX_OBSTACLES}</span>
        </div>
        <button
          onClick={onAddWall}
          disabled={full}
          className={`${ghostButton} w-full border-red-500/60 text-red-400 hover:bg-red-500 hover:text-white`}
        >
          + DUVAR EKLE
        </button>
        {full && <p className="text-[9px] text-slate-500 italic">En fazla {MAX_OBSTACLES} duvar.</p>}

        {selected ? (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Hareketli</span>
              <button
                onClick={onToggleMoving}
                role="switch"
                aria-checked={Boolean(selected.oscillate)}
                aria-label="Hareketli"
                className={`w-10 h-5 rounded-full p-1 transition-all ${selected.oscillate ? 'bg-red-600' : 'bg-slate-800'}`}
              >
                <div className={`w-3 h-3 bg-white rounded-full transform transition-transform ${selected.oscillate ? 'translate-x-5' : ''}`} />
              </button>
            </div>
            {selected.oscillate && (
              <>
                <RangeRow label="Genlik" value={selected.oscillate.amplitude} min={0.5} max={6} step={0.5} onChange={(v) => onOscChange({ amplitude: v })} />
                <RangeRow label="Hız" value={selected.oscillate.speed} min={0.2} max={3} step={0.1} onChange={(v) => onOscChange({ speed: v })} />
              </>
            )}
            <button onClick={onDelete} className={`${ghostButton} w-full border-slate-600 text-slate-300 hover:bg-slate-800`}>
              🗑 SEÇİLENİ SİL
            </button>
          </div>
        ) : (
          <p className="text-[9px] text-slate-500 italic leading-relaxed">
            * Duvarı seçmek için üstüne tıkla, köşelerinden boyutlandır.<br />
            * Topu ve portalı sürükleyerek yerleştir.<br />
            * Seçili duvarı Delete tuşuyla da silebilirsin.
          </p>
        )}
      </div>

      {/* Kaydet */}
      <div className="p-4 bg-[#020617] rounded-lg border border-blue-500/30 space-y-3">
        <span className={sectionTitle}>Bölüm</span>
        <input
          type="text"
          value={design.name}
          onChange={(e) => onNameChange(e.target.value)}
          maxLength={40}
          aria-label="Bölüm adı"
          className="w-full bg-[#0f172a] border border-slate-700 focus:border-blue-500 rounded-md px-3 py-2 text-sm text-blue-300 font-bold outline-none"
        />
        <div className="flex gap-2">
          <button onClick={onSave} className={`${ghostButton} flex-1 border-blue-500 bg-blue-600 text-white hover:bg-blue-500`}>
            KAYDET
          </button>
          <button onClick={onNew} className={`${ghostButton} flex-1 border-slate-600 text-slate-300 hover:bg-slate-800`}>
            YENİ
          </button>
        </div>
        {status && (
          <p role="status" className={`text-[10px] font-bold tracking-widest ${status.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
            {status.text}
          </p>
        )}
      </div>

      {/* Bölümlerim */}
      <div className="space-y-2">
        <span className={sectionTitle}>Bölümlerim</span>
        {savedLevels.length === 0 ? (
          <p className="text-[9px] text-slate-500 italic">Henüz kayıtlı bölüm yok.</p>
        ) : (
          <ul className="space-y-1">
            {savedLevels.map((lvl) => (
              <li key={lvl.id} className={`flex items-center gap-2 rounded border px-2 ${lvl.id === design.id ? 'border-blue-500/60 bg-blue-500/10' : 'border-slate-800'}`}>
                <button
                  onClick={() => onOpen(lvl)}
                  aria-label={`Aç: ${lvl.name}`}
                  className="flex-1 text-left py-2 text-xs text-slate-300 hover:text-white truncate"
                >
                  {lvl.name}
                  <span className="ml-2 text-[9px] text-slate-600">{lvl.obstacles.length} duvar</span>
                </button>
                <button
                  onClick={() => onRemove(lvl)}
                  aria-label={`Sil: ${lvl.name}`}
                  className="text-slate-600 hover:text-rose-400 px-1"
                >
                  🗑
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
