// Oyun fiziği. React'ten ve ekrandan bağımsız: sadece sayılarla çalışır, bu yüzden test edilebilir.

// Eski kod 60Hz ekranda kare başına 4 adım atıyordu → saniyede 240 adım.
// Artık ekran hızı ne olursa olsun saniyede sabit 240 adım atılır.
export const PHYSICS_STEP = 1 / 240;
const MAX_FRAME_TIME = 0.25; // Sekme arka plandan dönünce topun ışınlanmasını önler.

export const BALL_RADIUS = 0.24;
export const TARGET_RADIUS = 0.45;
const GROUND_SNAP_DEPTH = 2.0;
const SLOPE_ACCEL = 0.0005;
const DERIVATIVE_DX = 0.01;

/** Geçen gerçek süreyi sabit fizik adımlarına çevirir. */
export function createClock() {
  let accumulator = 0;
  return {
    advance(dtSeconds) {
      accumulator += Math.min(Math.max(dtSeconds, 0), MAX_FRAME_TIME);
      let steps = 0;
      // Küçük tolerans: 1/60'ın kayan nokta hatası yüzünden bir adım kaçırılmasın.
      while (accumulator >= PHYSICS_STEP - 1e-9) {
        accumulator -= PHYSICS_STEP;
        steps++;
      }
      return steps;
    },
    reset() {
      accumulator = 0;
    },
  };
}

/** Engelin verilen andaki dikey kayması (hareketli lazer kapısı için). */
export function obstacleOffset(obstacle, time) {
  const o = obstacle.oscillate;
  return o ? Math.sin(time * o.speed) * o.amplitude : 0;
}

function insideObstacle(ball, obstacle, time) {
  const dy = obstacleOffset(obstacle, time);
  return (
    ball.x > obstacle.x1 && ball.x < obstacle.x2 &&
    ball.y > obstacle.y1 + dy && ball.y < obstacle.y2 + dy
  );
}

/**
 * Topu bir fizik adımı ilerletir (ball nesnesini değiştirir).
 * @returns {'win' | 'dead' | null}
 */
export function stepBall(ball, fn, level, { target, bounds, time }) {
  ball.vy -= level.gravity;
  ball.x += ball.vx;
  ball.y += ball.vy;

  for (const obstacle of level.obstacles ?? []) {
    if (insideObstacle(ball, obstacle, time)) return 'dead';
  }

  // Çizgiye temas: topu çizginin üstüne oturt, eğime (türeve) göre hızlandır.
  const lineY = fn(ball.x);
  if (ball.y - BALL_RADIUS <= lineY && ball.y - BALL_RADIUS > lineY - GROUND_SNAP_DEPTH) {
    ball.y = lineY + BALL_RADIUS;
    const derivative = (fn(ball.x + DERIVATIVE_DX) - fn(ball.x - DERIVATIVE_DX)) / (2 * DERIVATIVE_DX);
    if (Number.isFinite(derivative)) {
      ball.vx -= derivative * SLOPE_ACCEL;
      ball.vy = derivative * ball.vx;
      ball.vx *= level.friction;
    }
  }

  if (Math.hypot(ball.x - target.x, ball.y - target.y) < TARGET_RADIUS) return 'win';

  if (ball.x < bounds.minX || ball.x > bounds.maxX || ball.y < bounds.minY || ball.y > bounds.maxY) {
    return 'dead';
  }
  return null;
}
