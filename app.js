(() => {
  'use strict';

  /* ---------------- Theme Toggle (instant Light <-> Dark, respects OS initially) ---------------- */
  const themeBtn = document.getElementById('themeBtn');
  const darkMQ = window.matchMedia('(prefers-color-scheme: dark)');

  function currentTheme() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
    return darkMQ.matches ? 'dark' : 'light';
  }

  function syncThemeIcon() {
    const active = currentTheme();
    themeBtn.dataset.mode = active;
    themeBtn.title = active === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    themeBtn.setAttribute('aria-label', themeBtn.title);
  }

  function applyTheme(next) {
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('wbrsi-theme', next); } catch (e) {}
    syncThemeIcon();
    renderTrendChart();
  }

  syncThemeIcon();
  themeBtn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    if (document.startViewTransition) {
      document.startViewTransition(() => applyTheme(next));
    } else {
      applyTheme(next);
    }
  });

  darkMQ.addEventListener('change', () => {
    if (!document.documentElement.hasAttribute('data-theme')) {
      syncThemeIcon();
      renderTrendChart();
    }
  });

  /* ---------------- Auto-playing HD Videos ---------------- */
  const autoVideos = [...document.querySelectorAll('video.auto-vid')];
  const dialog = document.getElementById('videoDialog');
  const dialogVideo = document.getElementById('dialogVideo');
  const dialogTitle = document.getElementById('dialogTitle');

  function syncVideos() {
    for (const v of autoVideos) {
      const hidden = Boolean(v.closest('[hidden]'));
      if (hidden || document.hidden || dialog.open) {
        v.pause();
        continue;
      }
      const r = v.getBoundingClientRect();
      const inView = r.bottom > -80 && r.top < window.innerHeight + 80;
      if (inView) {
        v.muted = true;
        v.play().catch(() => {});
      } else {
        v.pause();
      }
    }
  }

  const vidObs = new IntersectionObserver(syncVideos, { rootMargin: '80px 0px', threshold: 0.01 });
  autoVideos.forEach(v => vidObs.observe(v));
  document.addEventListener('visibilitychange', syncVideos);
  window.addEventListener('load', syncVideos);
  syncVideos();

  /* ---------------- Overview Video Switcher ---------------- */
  const overviewVideo = document.getElementById('overviewVideo');
  document.querySelectorAll('[data-overview]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-overview]').forEach(b => {
        const active = b === btn;
        b.classList.toggle('on', active);
        b.setAttribute('aria-selected', String(active));
      });
      overviewVideo.pause();
      overviewVideo.preload = 'none';
      overviewVideo.poster = btn.dataset.poster;
      overviewVideo.src = btn.dataset.overview;
      overviewVideo.load();
    });
  });

  /* ---------------- Method Tabs ---------------- */
  const methodTabs = [...document.querySelectorAll('#methodTabs .tab')];
  methodTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      methodTabs.forEach(t => {
        const on = t === tab;
        t.classList.toggle('on', on);
        t.setAttribute('aria-selected', String(on));
      });
      const targetId = tab.getAttribute('aria-controls');
      document.querySelectorAll('.method-panel').forEach(p => {
        p.hidden = p.id !== targetId;
      });
      syncVideos();
    });
  });

  /* ---------------- Simulation Tabs ---------------- */
  const simTabs = [...document.querySelectorAll('#simTabs .tab')];
  const simVideo = document.getElementById('simVideo');
  simTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const m = tab.dataset.model;
      simTabs.forEach(t => {
        const on = t === tab;
        t.classList.toggle('on', on);
        t.setAttribute('aria-selected', String(on));
      });
      document.querySelectorAll('.hbar-row').forEach(row => {
        row.classList.toggle('on', row.dataset.setting === m);
      });
      simVideo.pause();
      simVideo.src = `assets/videos/${m}.mp4`;
      simVideo.poster = `assets/images/${m}.webp`;
      simVideo.load();
      simVideo.muted = true;
      simVideo.play().catch(() => {});
    });
  });

  /* ---------------- Video Modal ---------------- */
  document.querySelectorAll('[data-modal-video]').forEach(btn => {
    btn.addEventListener('click', () => {
      overviewVideo.pause();
      dialogTitle.textContent = btn.dataset.modalTitle;
      dialogVideo.src = btn.dataset.modalVideo;
      dialog.showModal();
      syncVideos();
      dialogVideo.play().catch(() => {});
    });
  });

  document.getElementById('dialogClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    dialogVideo.pause();
    dialogVideo.removeAttribute('src');
    dialogVideo.load();
    syncVideos();
  });
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });

  /* ---------------- Active Nav Highlight ---------------- */
  const navLinks = [...document.querySelectorAll('#navLinks a')];
  const secObs = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      navLinks.forEach(a => a.classList.toggle('on', a.hash === `#${entry.target.id}`));
    }
  }, { rootMargin: '-20% 0px -65% 0px' });
  document.querySelectorAll('main section[id]').forEach(s => secObs.observe(s));

  /* ---------------- Animate Real-World Bar Chart ---------------- */
  const realChart = document.getElementById('realChart');
  const chartObs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      realChart.classList.add('in');
      chartObs.disconnect();
    }
  }, { threshold: 0.2 });
  chartObs.observe(realChart);

  /* ---------------- Theme-Aware Self-Improvement SVG Curve ---------------- */
  const ROUNDS = [0, 40, 0, 0, 0, 20, 40, 0, 20, 20, 20, 20, 20, 40, 20, 20, 40, 40, 60, 40, 60, 60, 80];
  const trendEl = document.getElementById('trendChart');
  const readoutEl = document.getElementById('curveReadout');

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function renderTrendChart() {
    const W = 520, H = 265;
    const pad = { l: 38, r: 16, t: 18, b: 36 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const xAt = i => pad.l + (i / (ROUNDS.length - 1)) * pw;
    const yAt = v => pad.t + (1 - v / 100) * ph;

    const accent = cssVar('--accent');
    const accent2 = cssVar('--accent-2');
    const rule = cssVar('--rule');
    const muted = cssVar('--muted');
    const surface = cssVar('--surface');

    const pts = ROUNDS.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
    const area = `${pad.l},${yAt(0).toFixed(1)} ${pts} ${xAt(ROUNDS.length - 1).toFixed(1)},${yAt(0).toFixed(1)}`;

    let grid = '';
    for (const tick of [0, 25, 50, 75, 100]) {
      const y = yAt(tick).toFixed(1);
      grid += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y}" y2="${y}" stroke="${rule}" stroke-dasharray="${tick === 0 ? '' : '3 4'}"/>`;
      grid += `<text x="${pad.l - 10}" y="${(+y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="${muted}" font-family="JetBrains Mono, monospace">${tick}</text>`;
    }

    let xLabels = '';
    for (const r of [1, 5, 10, 15, 20, 23]) {
      xLabels += `<text x="${xAt(r - 1).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="${muted}" font-family="JetBrains Mono, monospace">R${r}</text>`;
    }

    let dots = '';
    ROUNDS.forEach((v, i) => {
      dots += `<circle class="pt" data-round="${i + 1}" data-val="${v}" cx="${xAt(i).toFixed(1)}" cy="${yAt(v).toFixed(1)}" r="4" fill="${surface}" stroke="${accent}" stroke-width="2" style="cursor:pointer"/>`;
    });

    trendEl.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Self-improvement from 0 percent at round 1 to 80 percent at round 23">
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${accent}"/>
            <stop offset="100%" stop-color="${accent2}"/>
          </linearGradient>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="${accent}" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        ${grid}
        <polygon points="${area}" fill="url(#areaGrad)"/>
        <polyline points="${pts}" fill="none" stroke="url(#lineGrad)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
        ${dots}
        ${xLabels}
      </svg>
    `;

    trendEl.querySelectorAll('.pt').forEach(pt => {
      pt.addEventListener('pointerenter', () => {
        readoutEl.textContent = `Round ${pt.dataset.round} · ${pt.dataset.val}%`;
      });
    });
    trendEl.addEventListener('pointerleave', () => {
      readoutEl.textContent = 'Round 23 · 80%';
    });
  }

  renderTrendChart();

  /* ---------------- BibTeX copy ---------------- */
  const bibBtn = document.getElementById('bibCopy');
  const bibText = document.getElementById('bibText');
  if (bibBtn && bibText) {
    const label = bibBtn.querySelector('span');
    bibBtn.addEventListener('click', async () => {
      const text = bibText.textContent;
      try {
        await navigator.clipboard.writeText(text);
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      bibBtn.classList.add('copied');
      label.textContent = 'Copied';
      setTimeout(() => {
        bibBtn.classList.remove('copied');
        label.textContent = 'Copy';
      }, 1600);
    });
  }
})();
