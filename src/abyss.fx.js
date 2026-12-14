export function createAbyssEffects() {
  if (typeof document === 'undefined' || !document.body) {
    return { triggerBurst() {} };
  }

  const existing = document.querySelector('#abyss-live-canvas');
  if (existing) existing.remove();

  const canvas = document.createElement('canvas');
  canvas.id = 'abyss-live-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '1',
  });
  document.body.prepend(canvas);

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  const particles = [];
  const ripples = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function seedParticles() {
    particles.length = 0;
    const count = Math.min(64, Math.max(28, Math.floor((width * height) / 36000)));
    for (let i = 0; i < count; i += 1) {
      const isGold = i % 3 === 0;
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -0.18 - Math.random() * 0.35,
        alpha: 0.18 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        color: isGold ? '252, 211, 77' : '125, 211, 252',
      });
    }
  }

  function triggerBurst(clientX, clientY, kind = 'hit') {
    const x = typeof clientX === 'number' ? clientX : width * 0.5;
    const y = typeof clientY === 'number' ? clientY : height * 0.55;
    const rgb = kind === 'hit' || kind === 'sunk' ? '220, 38, 38' : '125, 211, 252';

    ripples.push({
      x,
      y,
      radius: 8,
      maxRadius: kind === 'sunk' ? 140 : 88,
      alpha: 0.85,
      rgb,
    });

    const sparkCount = kind === 'sunk' ? 24 : 12;
    for (let i = 0; i < sparkCount; i += 1) {
      const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.35;
      const speed = 1.4 + Math.random() * (kind === 'sunk' ? 4.2 : 2.6);
      particles.push({
        x,
        y,
        r: 1.5 + Math.random() * 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 0.95,
        phase: 0,
        color: kind === 'miss' ? '125, 211, 252' : '252, 211, 77',
        life: 36 + Math.floor(Math.random() * 22),
      });
    }
  }

  function tick() {
    if (ctx) {
      ctx.clearRect(0, 0, width, height);

      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const rp = ripples[i];
        rp.radius += 2.6;
        rp.alpha *= 0.955;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rp.rgb}, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        if (rp.radius >= rp.maxRadius || rp.alpha <= 0.02) {
          ripples.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.phase += 0.03;
        p.x += p.vx + Math.sin(p.phase) * 0.22;
        p.y += p.vy;

        if (typeof p.life === 'number') {
          p.vx *= 0.95;
          p.vy *= 0.95;
          p.life -= 1;
          p.alpha = Math.max(0, p.life / 45);
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
        } else {
          if (p.y < -12) p.y = height + 12;
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha.toFixed(3)})`;
        ctx.fill();
      }
    }

    window.requestAnimationFrame(tick);
  }

  resize();
  seedParticles();
  window.addEventListener('resize', () => {
    resize();
    seedParticles();
  });
  window.requestAnimationFrame(tick);

  return { triggerBurst };
}