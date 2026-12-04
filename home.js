// Homepage interactions: network background, typed roles, experience tabs, scroll reveal.
(() => {
  document.documentElement.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Network background ----------
     Drifting nodes link to neighbours within reach; the cursor acts as a node
     that pulls in nearby links, a nod to the idea-linking (linkography) work. */
  const hero = document.querySelector('.home-hero');
  const canvas = document.querySelector('.net-canvas');
  if (hero && canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue('--accent').trim() || '#005288';
    let w = 0, h = 0, nodes = [], raf = 0, visible = true;
    const mouse = { x: -9999, y: -9999 };
    const LINK = 140, MOUSE_LINK = 190;

    const rgba = (hex, a) => {
      const m = hex.replace('#', '');
      const n = parseInt(m.length === 3 ? m.replace(/./g, c => c + c) : m, 16);
      return `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${a})`;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, Math.max(28, (w * h) / 16000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: 1.4 + Math.random() * 2
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const n of nodes) {
        if (!reduceMotion) {
          n.x += n.vx; n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            ctx.strokeStyle = rgba(accent, 0.22 * (1 - d / LINK));
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (dm < MOUSE_LINK) {
          ctx.strokeStyle = rgba(accent, 0.5 * (1 - dm / MOUSE_LINK));
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          if (!reduceMotion) { a.x += (mouse.x - a.x) * 0.004; a.y += (mouse.y - a.y) * 0.004; }
        }
      }
      for (const n of nodes) {
        const near = Math.hypot(n.x - mouse.x, n.y - mouse.y) < MOUSE_LINK;
        ctx.fillStyle = rgba(accent, near ? 0.85 : 0.45);
        ctx.beginPath(); ctx.arc(n.x, n.y, near ? n.r + 1 : n.r, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduceMotion && visible) raf = requestAnimationFrame(draw);
    };

    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      if (reduceMotion) draw();
    });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; if (reduceMotion) draw(); });

    // Only animate while the hero is on screen.
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) draw();
    }).observe(hero);

    let t;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { resize(); draw(); }, 150); });
    resize(); draw();
  }

  /* ---------- Typed roles ---------- */
  const typed = document.querySelector('.typed');
  if (typed && !reduceMotion) {
    const words = typed.dataset.words.split('|');
    let wi = 0, ci = words[0].length, deleting = true;
    const tick = () => {
      let delay;
      if (deleting) {
        ci--;
        delay = 45;
        if (ci === 0) { deleting = false; wi = (wi + 1) % words.length; delay = 350; }
      } else {
        ci++;
        delay = 85;
        if (ci === words[wi].length) { deleting = true; delay = 1900; }
      }
      typed.textContent = words[wi].slice(0, ci) || '​';
      setTimeout(tick, delay);
    };
    setTimeout(tick, 2200);
  }

  /* ---------- Experience tabs ---------- */
  const tabs = [...document.querySelectorAll('.xp-tabs [role="tab"]')];
  const select = tab => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', e => {
      const next = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (next) { e.preventDefault(); const t = tabs[(i + next + tabs.length) % tabs.length]; select(t); t.focus(); }
    });
  });

  /* ---------- Reveal on scroll ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('in'));
  }
})();
