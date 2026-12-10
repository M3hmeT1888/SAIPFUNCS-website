// Tüm oyun modlarının ortak beyni: oyun döngüsü, fizik adımları, çizim, başlat/duraklat.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createClock, stepBall } from '../engine/physics';
import { drawScene, getViewport, screenBounds } from './render';
import { fitView, fitZoom } from './view';

/** Bölümde görünmesi gereken noktalar: top, portal ve engel köşeleri (hareket aralığı dahil). */
function defaultFitPoints(level) {
  const points = [level.start, level.target];
  for (const o of level.obstacles ?? []) {
    const amp = o.oscillate?.amplitude ?? 0;
    points.push({ x: o.x1, y: o.y1 - amp }, { x: o.x2, y: o.y2 + amp });
  }
  return points;
}

/**
 * @param {object} options
 * @param {object} options.level  { start, target, gravity, friction, zoom, obstacles }
 * @param {(x:number)=>number} options.fn  Derlenmiş denklem
 * @param {string} options.lineColor
 * @param {boolean} options.autoRestart  Top kaybolunca otomatik tekrar başlasın mı
 * @param {object} [options.fixedBounds]  Verilirse ekran yerine bu dünya sınırları kullanılır
 * @param {() => void} [options.onWin]
 * @param {{selectedIndex:number|null}} [options.editor]  Verilirse editör görünümü çizilir
 * @param {{x:number,y:number}[]} [options.fitPoints]  Ekrana sığdırılacak noktalar (varsayılan: top, portal, engeller)
 * @param {boolean} [options.fitCenter]  Sığdırırken kamerayı noktaların ortasına al
 * @param {boolean} [options.keyboard=true]  Enter ile başlat/duraklat açık mı
 * @param {() => void} [options.onStart]  Baştan başlatılınca (devam ettirmede değil)
 */
export function useSimulation({ level, fn, lineColor, autoRestart, fixedBounds, onWin, onStart, editor, keyboard = true, fitPoints, fitCenter = false }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused'

  // userAdjusted: oyuncu kendisi kaydırdı/zoom yaptıysa otomatik sığdırma durur.
  const viewRef = useRef({ pan: { x: 0, y: 0 }, zoom: level.zoom, userAdjusted: false });
  const sizeRef = useRef({ width: 0, height: 0 });
  const checkpointRef = useRef({ ...level.start });
  const ballRef = useRef({ ...level.start, vx: 0, vy: 0 });
  const targetRef = useRef({ ...level.target });

  // Döngünün her karede en güncel değerleri görmesi için ref'ler.
  // Böylece denklem her değiştiğinde döngü baştan kurulmaz.
  const live = useRef({});
  live.current = { level, fn, lineColor, autoRestart, fixedBounds, onWin, onStart, editor, keyboard, fitPoints, fitCenter, status };

  const resetBall = useCallback(() => {
    ballRef.current = { ...checkpointRef.current, vx: 0, vy: 0 };
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    resetBall();
  }, [resetBall]);

  const toggle = useCallback(() => {
    const current = live.current.status;
    if (current === 'playing') return setStatus('paused');
    if (current === 'paused') return setStatus('playing');
    resetBall();
    live.current.onStart?.();
    setStatus('playing');
  }, [resetBall]);

  /** Topun başlangıç noktasını ve hedefi değiştirir (sandbox sürükleme, sonsuz mod). */
  const placeBall = useCallback((pos) => {
    checkpointRef.current = { x: pos.x, y: pos.y };
    ballRef.current = { x: pos.x, y: pos.y, vx: 0, vy: 0 };
  }, []);
  const placeTarget = useCallback((pos) => {
    targetRef.current = { x: pos.x, y: pos.y };
  }, []);

  /** Fare konumunu dünya koordinatına çevirir. */
  const toWorld = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, sx: 0, sy: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const vp = getViewport(sizeRef.current, viewRef.current);
    return { x: (sx - vp.cx) / vp.unit, y: (vp.cy - sy) / vp.unit, sx, sy };
  }, []);

  // Enter: başlat / duraklat / devam et.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Enter' || !live.current.keyboard) return;
      // Odaktaki bir butonda Enter zaten tıklama üretir; iki kez tetiklenmesin.
      if (e.target instanceof HTMLButtonElement) return;
      toggle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggle]);

  // Oyun döngüsü: sadece bir kez kurulur.
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;
    const ctx = canvas.getContext('2d');

    // Pencere VEYA yan panel boyutu değişince canvas'ı yeniden boyutlandır.
    // Telefonlarda (yüksek piksel yoğunluğu) bulanık görünmemesi için cihaz pikseliyle çizilir.
    let dpr = 1;
    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      const width = container.clientWidth;
      const height = container.clientHeight;
      sizeRef.current = { width, height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const clock = createClock();
    let time = 0;
    let last = performance.now();
    let frameId;

    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now;
      time += dt;

      const s = live.current;
      const view = viewRef.current;
      if (!view.userAdjusted) {
        const points = s.fitPoints ?? defaultFitPoints(s.level);
        if (s.fitCenter) Object.assign(view, fitView(sizeRef.current, points, s.level.zoom));
        else view.zoom = fitZoom(sizeRef.current, points, s.level.zoom);
      }
      const vp = getViewport(sizeRef.current, view);

      if (s.status === 'playing') {
        const steps = clock.advance(dt);
        const bounds = s.fixedBounds ?? screenBounds(vp);
        for (let i = 0; i < steps; i++) {
          const result = stepBall(ballRef.current, s.fn, s.level, {
            target: targetRef.current,
            bounds,
            time,
          });
          if (result === 'win') {
            live.current.status = 'idle'; // Aynı karede tekrar kazanmasın.
            setStatus('idle');
            s.onWin?.();
            break;
          }
          if (result === 'dead') {
            resetBall();
            if (!s.autoRestart) {
              live.current.status = 'idle';
              setStatus('idle');
              break;
            }
          }
        }
      } else {
        clock.reset();
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(ctx, vp, {
        fn: s.fn,
        lineColor: s.lineColor,
        ball: ballRef.current,
        target: targetRef.current,
        obstacles: s.level.obstacles ?? [],
        zoom: view.zoom,
        time,
        editor: s.editor,
      });
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [resetBall]);

  return {
    canvasRef,
    containerRef,
    status,
    isPlaying: status === 'playing',
    isPaused: status === 'paused',
    toggle,
    reset,
    placeBall,
    placeTarget,
    toWorld,
    viewRef,
    ballRef,
    targetRef,
  };
}
