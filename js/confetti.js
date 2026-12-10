// Coriandoli leggeri su canvas
const COLORS = ['#ff6b5b', '#ffc93c', '#22c3a0', '#7b61ff', '#3db2ff', '#ff6fb5'];

export function confetti(count = 140) {
  const cv = document.getElementById('confetti');
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dpr = window.devicePixelRatio || 1;
  const W = (cv.width = innerWidth * dpr);
  const H = (cv.height = innerHeight * dpr);
  const c = cv.getContext('2d');
  const parts = Array.from({ length: count }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3,
    y: H * 0.35,
    vx: (Math.random() - 0.5) * 18 * dpr,
    vy: (-Math.random() * 16 - 6) * dpr,
    r: (5 + Math.random() * 6) * dpr,
    a: Math.random() * Math.PI,
    va: (Math.random() - 0.5) * 0.4,
    col: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));
  const start = performance.now();
  (function frame(now) {
    const t = now - start;
    c.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.45 * dpr; p.vx *= 0.99;
      p.x += p.vx; p.y += p.vy; p.a += p.va;
      c.save();
      c.translate(p.x, p.y); c.rotate(p.a);
      c.globalAlpha = Math.max(0, 1 - t / 3000);
      c.fillStyle = p.col;
      c.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      c.restore();
    }
    if (t < 3000) requestAnimationFrame(frame);
    else c.clearRect(0, 0, W, H);
  })(start);
}
