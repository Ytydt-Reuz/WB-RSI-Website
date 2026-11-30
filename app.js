/* Local, dependency-free interactions. The narrated overview never autoplays. */
(() => {
  'use strict';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clips = [...document.querySelectorAll('video[data-loop]')];
  const overview = document.getElementById('overview-video');
  const control = document.getElementById('clip-control');
  const dialog = document.getElementById('clip-dialog');
  const detail = document.getElementById('detail-video');
  let clipsPaused = motion.matches;

  function syncClips() {
    control.setAttribute('aria-pressed', String(clipsPaused));
    control.querySelector('.playback-label').textContent = clipsPaused ? 'Play clips' : 'Pause clips';
    control.querySelector('.playback-icon').textContent = clipsPaused ? '▶' : 'Ⅱ';
    for (const clip of clips) {
      const box = clip.getBoundingClientRect();
      const visibleWidth = Math.max(0, Math.min(box.right, window.innerWidth) - Math.max(box.left, 0));
      const visibleHeight = Math.max(0, Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0));
      const inView = box.width > 0 && box.height > 0 && visibleWidth * visibleHeight / (box.width * box.height) >= .12;
      const canPlay = !clipsPaused && !document.hidden && !dialog.open && inView && !clip.closest('[hidden]');
      if (!canPlay) { clip.pause(); continue; }
      if (!clip.hasAttribute('src')) { clip.src = clip.dataset.src; clip.load(); }
      clip.muted = true;
      clip.play().catch(() => { /* Keep the poster if the browser requires a gesture. */ });
    }
  }
  const videoObserver = new IntersectionObserver(syncClips, { threshold: [0, .12, .5] });
  clips.forEach(clip => videoObserver.observe(clip));
  // Recheck after scrolling too: embedded pages can receive delayed observer ticks.
  let scrollTimer;
  window.addEventListener('scroll', () => { clearTimeout(scrollTimer); scrollTimer = setTimeout(syncClips, 80); }, { passive: true });
  window.addEventListener('resize', syncClips);
  control.addEventListener('click', () => {
    clipsPaused = !clipsPaused;
    if (!clipsPaused) overview.pause();
    syncClips();
  });
  overview.addEventListener('play', () => { clipsPaused = true; syncClips(); });
  document.addEventListener('visibilitychange', syncClips);
  motion.addEventListener('change', event => { clipsPaused = event.matches; syncClips(); });
  syncClips();

  // Arrow keys, Home and End select tabs; Tab continues into the active panel.
  function bindTabs(list, activate) {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    function select(tab) {
      tabs.forEach(item => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      activate(tab);
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next === undefined) return;
        event.preventDefault();
        tabs[next].focus();
        select(tabs[next]);
      });
    });
  }
  const simulationVideo = document.getElementById('simulation-video');
  bindTabs(document.querySelector('.model-tabs'), tab => {
    const model = tab.dataset.model;
    simulationVideo.pause();
    simulationVideo.removeAttribute('src');
    simulationVideo.dataset.src = `assets/videos/${model}.mp4`;
    simulationVideo.poster = `assets/images/${model}.webp`;
    simulationVideo.setAttribute('aria-label', `Selected ${tab.textContent.trim()} simulation examples in first-person and third-person views`);
    simulationVideo.load();
    document.getElementById('simulation-panel').setAttribute('aria-labelledby', tab.id);
    document.querySelectorAll('[data-setting]').forEach(row => row.classList.toggle('selected', row.dataset.setting === model));
    syncClips();
  });
  bindTabs(document.querySelector('.method-tabs'), tab => {
    document.querySelectorAll('.method-panel').forEach(panel => { panel.hidden = panel.id !== tab.getAttribute('aria-controls'); });
    syncClips();
  });

  document.querySelectorAll('button[data-video]').forEach(button => {
    button.addEventListener('click', () => {
      overview.pause();
      detail.pause();
      detail.src = button.dataset.video;
      detail.poster = button.dataset.video.replace('/videos/', '/images/').replace('.mp4', '.webp');
      document.getElementById('dialog-title').textContent = button.dataset.title;
      detail.setAttribute('aria-label', button.dataset.title);
      dialog.showModal();
      syncClips();
      detail.play().catch(() => {});
    });
  });
  document.getElementById('dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { detail.pause(); detail.removeAttribute('src'); detail.load(); syncClips(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  const menu = document.querySelector('.menu-toggle');
  const links = document.getElementById('nav-links');
  function closeMenu() { menu.setAttribute('aria-expanded', 'false'); links.classList.remove('open'); }
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    links.classList.toggle('open', open);
  });
  links.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
  window.matchMedia('(min-width: 851px)').addEventListener('change', closeMenu);
  const sectionObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      links.querySelectorAll('a').forEach(link => {
        const active = link.hash === `#${entry.target.id}`;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  }, { rootMargin: '-15% 0px -65% 0px' });
  document.querySelectorAll('main>section[id]').forEach(section => sectionObserver.observe(section));

  const readout = document.getElementById('curve-readout');
  const points = document.querySelectorAll('.curve-point');
  points.forEach(point => {
    const describe = () => { readout.textContent = `Round ${point.dataset.round} · ${point.dataset.value}%`; };
    point.addEventListener('pointerenter', describe);
    point.addEventListener('focus', describe);
  });
  document.getElementById('trend-chart').addEventListener('pointerleave', () => { readout.textContent = 'Round 23 · 80%'; });
})();
