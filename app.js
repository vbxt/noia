(() => {
  const canvas = document.getElementById('wallpaper-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  const palettes = {
    aurora: {
      bg: '#05070e',
      colors: ['#00f5d4', '#7b2cbf', '#3a86ff', '#4cc9f0'],
      line: 'rgba(0, 245, 212, '
    },
    solar: {
      bg: '#0d0507',
      colors: ['#ff9e00', '#ff0054', '#ff5400', '#ffbd00'],
      line: 'rgba(255, 158, 0, '
    },
    sakura: {
      bg: '#0b0610',
      colors: ['#ff70a6', '#9d4edd', '#ff9770', '#e0aaff'],
      line: 'rgba(255, 112, 166, '
    },
    abyss: {
      bg: '#02040a',
      colors: ['#38bdf8', '#1d4ed8', '#2dd4bf', '#818cf8'],
      line: 'rgba(56, 189, 248, '
    }
  };

  const state = {
    palette: 'aurora',
    mode: 'constellation',
    speed: 1.0,
    density: 110,
    width: 0,
    height: 0,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    mouse: { x: -9999, y: -9999, active: false },
    time: 0
  };

  let particles = [];
  let blobs = [];

  function resize() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = state.width * state.dpr;
    canvas.height = state.height * state.dpr;
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    initBlobs();
    syncParticles();
  }

  function initBlobs() {
    const pal = palettes[state.palette];
    blobs = Array.from({ length: 4 }, (_, i) => ({
      x: Math.random() * state.width,
      y: Math.random() * state.height,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      radius: Math.max(state.width, state.height) * (0.28 + Math.random() * 0.16),
      color: pal.colors[i % pal.colors.length]
    }));
  }

  function createParticle() {
    const pal = palettes[state.palette];
    return {
      x: Math.random() * state.width,
      y: Math.random() * state.height,
      vx: (Math.random() - 0.5) * 0.9,
      vy: (Math.random() - 0.5) * 0.9,
      size: 1.4 + Math.random() * 2.4,
      color: pal.colors[Math.floor(Math.random() * pal.colors.length)],
      alpha: 0.45 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2
    };
  }

  function syncParticles() {
    while (particles.length < state.density) {
      particles.push(createParticle());
    }
    if (particles.length > state.density) {
      particles.length = state.density;
    }
  }

  function drawAuroraBlobs() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of blobs) {
      b.x += b.vx * state.speed;
      b.y += b.vy * state.speed;

      if (b.x < -b.radius * 0.4 || b.x > state.width + b.radius * 0.4) b.vx *= -1;
      if (b.y < -b.radius * 0.4 || b.y > state.height + b.radius * 0.4) b.vy *= -1;

      const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.radius);
      grad.addColorStop(0, b.color + '28');
      grad.addColorStop(0.55, b.color + '0c');
      grad.addColorStop(1, 'transparent');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function updateAndDrawConstellation() {
    const pal = palettes[state.palette];
    const maxDist = 135;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (state.mouse.active) {
        const dx = state.mouse.x - p.x;
        const dy = state.mouse.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 160 && dist > 1) {
          const force = (160 - dist) / 160;
          p.x -= (dx / dist) * force * 2.2 * state.speed;
          p.y -= (dy / dist) * force * 2.2 * state.speed;
        }
      }

      p.x += p.vx * state.speed;
      p.y += p.vy * state.speed;

      if (p.x < 0) p.x = state.width;
      if (p.x > state.width) p.x = 0;
      if (p.y < 0) p.y = state.height;
      if (p.y > state.height) p.y = 0;

      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dist = Math.hypot(dx, dy);
        if (dist < maxDist) {
          const opacity = (1 - dist / maxDist) * 0.28;
          ctx.strokeStyle = pal.line + opacity.toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function updateAndDrawFlow() {
    for (const p of particles) {
      const angle =
        Math.sin(p.x * 0.004 + state.time * 0.4) * Math.PI +
        Math.cos(p.y * 0.004 - state.time * 0.3) * Math.PI;

      p.x += Math.cos(angle) * 1.6 * state.speed;
      p.y += Math.sin(angle) * 1.6 * state.speed;

      if (state.mouse.active) {
        const dx = p.x - state.mouse.x;
        const dy = p.y - state.mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120 && dist > 1) {
          p.x += (dx / dist) * 2.5;
          p.y += (dy / dist) * 2.5;
        }
      }

      if (p.x < 0) p.x = state.width;
      if (p.x > state.width) p.x = 0;
      if (p.y < 0) p.y = state.height;
      if (p.y > state.height) p.y = 0;

      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha * 0.85;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPrismPulse() {
    const pal = palettes[state.palette];
    const cx = state.width / 2;
    const cy = state.height / 2;
    const count = 7;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const progress = ((state.time * 0.18 * state.speed) + i / count) % 1;
      const radius = progress * Math.min(state.width, state.height) * 0.65;
      const alpha = (1 - progress) * 0.45;
      const sides = 6;
      const rot = state.time * 0.15 * (i % 2 === 0 ? 1 : -1);

      ctx.strokeStyle = pal.colors[i % pal.colors.length];
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let s = 0; s <= sides; s++) {
        const a = rot + (s / sides) * Math.PI * 2;
        const px = cx + Math.cos(a) * radius;
        const py = cy + Math.sin(a) * radius;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    updateAndDrawConstellation();
  }

  function animate() {
    const pal = palettes[state.palette];
    state.time += 0.016 * state.speed;

    if (state.mode === 'flow') {
      ctx.fillStyle = pal.bg + '22';
      ctx.fillRect(0, 0, state.width, state.height);
    } else {
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, state.width, state.height);
    }

    drawAuroraBlobs();

    if (state.mode === 'constellation') {
      updateAndDrawConstellation();
    } else if (state.mode === 'flow') {
      updateAndDrawFlow();
    } else {
      drawPrismPulse();
    }

    requestAnimationFrame(animate);
  }

  // Mouse & Touch Parallax
  const geoLayer = document.getElementById('geo-layer');
  window.addEventListener('pointermove', (e) => {
    state.mouse.x = e.clientX;
    state.mouse.y = e.clientY;
    state.mouse.active = true;

    const nx = (e.clientX / state.width - 0.5) * 18;
    const ny = (e.clientY / state.height - 0.5) * 18;
    geoLayer.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
  });

  window.addEventListener('pointerleave', () => {
    state.mouse.active = false;
  });

  // Auth Form Interactions (aligned with backend /api/login & /api/signup)
  const msg = document.getElementById('msg');
  const togglePw = document.getElementById('toggle-password');
  const passwordInput = document.getElementById('password');

  togglePw.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePw.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
  });

  async function callAuth(path) {
    const body = JSON.stringify({
      email: document.getElementById('email').value,
      password: passwordInput.value
    });
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      credentials: 'same-origin'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || 'Something went wrong');
    return data;
  }

  document.getElementById('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    try {
      await callAuth('/api/login');
      window.location.href = '/editor.html';
    } catch (err) {
      msg.textContent = err.message;
    }
  });

  document.getElementById('signup-btn').addEventListener('click', async () => {
    msg.textContent = '';
    try {
      await callAuth('/api/signup');
      msg.textContent = 'Account created. Now log in.';
    } catch (err) {
      msg.textContent = err.message;
    }
  });

  document.getElementById('google-btn').addEventListener('click', () => {
    window.location.href = '/api/auth/google';
  });

  window.addEventListener('resize', resize);
  resize();
  animate();
})();
