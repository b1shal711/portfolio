/**
 * The creative layer: commit city, request trace, on-call (night) mode, load test, and the on-call game.
 * Exposes window.FX so the terminal can trigger each one.
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const FX = (window.FX = {});

  /* ═════════════ 1. commit city ═════════════ */
  const days = window.COMMIT_DAYS || [];
  const weekOf = (d) => {
    const t = new Date(d + 'T00:00:00Z');
    return Math.floor((t - Date.UTC(2026, 0, 1)) / (7 * 864e5));
  };
  const weeks = Array.from({ length: 50 }, (_, i) => ({ i, c: 0, n: 0, start: new Date(Date.UTC(2026, 0, 1 + i * 7)) }));
  days.forEach(([d, c, n]) => { const w = weeks[weekOf(d)]; if (w) { w.c += c; w.n += n; } });

  // Night-shift card numbers.
  const nightTotal = days.reduce((a, d) => a + d[2], 0);
  const nightDays = days.filter((d) => d[2] > 0);
  const best = nightDays.slice().sort((a, b) => b[2] - a[2])[0];
  const fmtDay = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  $('nightCount').textContent = nightTotal;
  $('nightDays').textContent = nightDays.length;
  if (best) $('nightBest').textContent = `${fmtDay(best[0])}, ${best[2]} commits before 5 AM`;

  function drawCity() {
    const host = $('city');
    host.innerHTML = '';
    const W = Math.max(host.clientWidth || 1000, 600), H = 260, ground = H - 26;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H }, host);

    // sky: stars + moon
    const sky = el('g', { class: 'sky' }, svg);
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 70; i++) el('circle', { cx: rnd() * W, cy: rnd() * (ground - 120), r: rnd() * 1.1 + 0.3, class: 'star', style: `animation-delay:${(rnd() * 4).toFixed(2)}s` }, sky);
    el('circle', { cx: W * 0.55, cy: 42, r: 18, class: 'moon' }, sky);
    el('circle', { cx: W * 0.55 + 8, cy: 36, r: 16, class: 'moon-cut' }, sky);

    const n = weeks.length, gap = 3;
    const bw = Math.max(8, Math.floor((W - 20) / n) - gap);
    const cols = Math.max(2, Math.floor((bw - 4) / 5));
    const win = 3, step = 5;
    const maxRows = Math.max(...weeks.map((w) => Math.ceil(w.c / cols)));
    const scale = Math.min(1, (ground - 40) / (maxRows * step + 10));
    const tallest = weeks.reduce((a, b) => (b.c > a.c ? b : a));
    const city = el('g', { class: 'buildings' }, svg);

    weeks.forEach((w, idx) => {
      const x = 10 + idx * (bw + gap);
      const rows = Math.ceil(w.c / cols);
      const h = w.c ? Math.max(10, (rows * step + 8) * scale) : 4;
      const g = el('g', { class: 'bld' + (w.c ? '' : ' empty'), style: `--d:${idx * 18}ms` }, city);
      g.dataset.idx = idx;
      el('rect', { x, y: ground - h, width: bw, height: h, class: 'wall', rx: 1 }, g);
      if (w === tallest) {
        el('line', { x1: x + bw / 2, y1: ground - h, x2: x + bw / 2, y2: ground - h - 18, class: 'antenna' }, g);
        el('circle', { cx: x + bw / 2, cy: ground - h - 19, r: 2, class: 'beacon' }, g);
      }
      // windows: one per commit, night ones lit amber, filled from the top floor down
      let k = 0;
      const nightSet = new Set();
      for (let j = 0; j < w.n; j++) nightSet.add(Math.floor(((j * 7 + idx * 3) % Math.max(1, w.c))));
      for (let r = 0; r < rows && k < w.c; r++) {
        for (let c = 0; c < cols && k < w.c; c++, k++) {
          const wy = ground - 4 - (r + 1) * step * scale;
          const wx = x + 2 + c * ((bw - 4) / cols) + ((bw - 4) / cols - win) / 2;
          el('rect', { x: wx, y: wy, width: win, height: Math.max(2, win * scale), class: nightSet.has(k) ? 'w night' : 'w' }, g);
        }
      }
      el('rect', { x: x - gap / 2, y: 0, width: bw + gap, height: ground, class: 'hit' }, g);
    });

    // ground + month labels
    el('line', { x1: 0, x2: W, y1: ground, y2: ground, class: 'ground' }, svg);
    'JFMAMJJASOND'.split('').forEach((m, i) => {
      const wk = Math.floor((Date.UTC(2026, i, 1) - Date.UTC(2026, 0, 1)) / (7 * 864e5));
      const t = el('text', { x: 10 + wk * (bw + gap), y: H - 8, class: 'mlabel' }, svg);
      t.textContent = m;
    });

    // tooltip
    const tip = $('cityTip');
    svg.addEventListener('pointermove', (e) => {
      const g = e.target.closest('.bld');
      if (!g) { tip.hidden = true; return; }
      const w = weeks[+g.dataset.idx];
      const s = w.start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
      tip.innerHTML = `week of ${s}<br><b>${w.c}</b> commit${w.c === 1 ? '' : 's'}${w.n ? ` · <span class="amber">${w.n} after midnight</span>` : ''}${w === tallest ? '<br><span class="dim">tallest building in town</span>' : ''}`;
      const r = host.getBoundingClientRect();
      tip.hidden = false;
      tip.style.left = Math.min(r.width - 190, Math.max(0, e.clientX - r.left - 60)) + 'px';
      tip.style.top = (e.clientY - r.top - 70) + 'px';
    });
    svg.addEventListener('pointerleave', () => (tip.hidden = true));
  }
  drawCity();
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawCity, 150); });
  new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { $('city').classList.add('built'); o.disconnect(); } }), { threshold: 0.3 }).observe($('city'));

  /* ═════════════ 2. request trace ═════════════ */
  const spans = [
    ['whoami', 'GET /whoami', 12], ['metrics', 'GET /metrics', 38], ['services', 'GET /shipped', 54],
    ['how', 'GET /how', 27], ['play', 'POST /play', 61], ['deployments', 'GET /career', 33],
    ['stack', 'GET /health', 9], ['loadtest', 'POST /loadtest', 44], ['config', 'GET /config', 6], ['jobs', 'GET /jobs', 11],
  ].filter(([id]) => $(id));
  const total = spans.reduce((a, s) => a + s[2], 0);
  const traceId = Math.random().toString(16).slice(2, 10);
  $('trId').textContent = traceId; $('ftTrace').textContent = traceId; $('ftTime').textContent = total + 'ms';
  const rowsEl = $('trRows'), bar = $('traceBar');
  let acc = 0;
  const rows = spans.map(([id, label, ms]) => {
    const r = document.createElement('a');
    r.className = 'tr-row'; r.href = '#' + id;
    r.innerHTML = `<span class="tr-label">${label}</span><span class="tr-ms">${ms}ms</span><span class="tr-track"><i style="left:${(acc / total) * 100}%;--w:${(ms / total) * 100}%"></i></span>`;
    rowsEl.appendChild(r);
    const seg = document.createElement('i'); seg.style.width = (ms / total) * 100 + '%'; bar.appendChild(seg);
    acc += ms;
    return { id, ms, r, fill: r.querySelector('i'), seg };
  });
  function onScroll() {
    let done = 0;
    rows.forEach((s) => {
      const sec = $(s.id).getBoundingClientRect();
      const vh = innerHeight;
      const p = Math.max(0, Math.min(1, (vh * 0.6 - sec.top) / Math.max(1, sec.height)));
      s.fill.style.transform = `scaleX(${p})`;
      s.seg.style.setProperty('--p', p);
      s.r.classList.toggle('active', p > 0 && p < 1);
      s.r.classList.toggle('done', p >= 1);
      done += s.ms * p;
    });
    const atEnd = $('end').getBoundingClientRect().top < innerHeight;
    const foot = $('trFoot');
    if (atEnd) {
      foot.innerHTML = `<span class="g">200 OK</span> · ${total}ms`;
      $('ftTime').textContent = total + 'ms';
      $('trace').classList.add('complete');
    } else {
      foot.innerHTML = `<span class="dim">in flight… ${Math.round(done)}ms</span>`;
      $('trace').classList.remove('complete');
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ═════════════ 3. on-call (night) mode ═════════════ */
  const pager = $('pager'), pmsg = $('pagerMsg');
  const msgs = [
    `${nightTotal} commits after midnight in 2026`,
    best ? `worst night: ${fmtDay(best[0])} · ${best[2]} commits` : 'quiet night',
    'all systems nominal… for now',
    'coffee level: critical',
    'p99: 1 coffee',
  ];
  let mi = 0, mt;
  FX.night = (on) => {
    const want = on ?? !document.body.classList.contains('night');
    document.body.classList.toggle('night', want);
    pager.hidden = !want;
    clearInterval(mt);
    if (want) {
      const t = new Date();
      pmsg.textContent = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')} · ON CALL`;
      mt = setInterval(() => { pmsg.textContent = msgs[mi++ % msgs.length]; }, 2600);
    }
    return want;
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-night-toggle]')) FX.night(); });
  const hr = new Date().getHours();
  if (hr < 5) FX.night(true);

  /* ═════════════ 4. load test ═════════════ */
  const cv = $('ltCanvas'), ctx = cv.getContext('2d');
  const css = (v) => getComputedStyle(document.body).getPropertyValue(v).trim();
  let running = false;
  function sizeCanvas() {
    const dpr = devicePixelRatio || 1;
    cv.width = cv.clientWidth * dpr; cv.height = 180 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function plot(lat, rps, limitAt) {
    const W = cv.clientWidth, H = 180;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = '#1f2a36'; ctx.lineWidth = 1;
    for (let y = 30; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const N = 120;
    const line = (arr, max, color, fill) => {
      if (!arr.length) return;
      ctx.beginPath();
      arr.forEach((v, i) => { const x = (i / (N - 1)) * W, y = H - 10 - (v / max) * (H - 30); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
      if (fill) { ctx.lineTo(((arr.length - 1) / (N - 1)) * W, H); ctx.lineTo(0, H); ctx.fillStyle = fill; ctx.fill(); }
    };
    line(rps, 2200, '#334155', 'rgba(125,211,252,.06)');
    line(lat, 60, css('--green') || '#34d399');
    if (limitAt != null) {
      const x = (limitAt / (N - 1)) * W;
      ctx.setLineDash([4, 4]); ctx.strokeStyle = '#fbbf24';
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24'; ctx.font = '11px JetBrains Mono, monospace'; ctx.fillText('rate limiter', x + 6, 16);
    }
    ctx.fillStyle = '#7b8a9c'; ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillText('latency (ms)', 8, H - 14);
  }
  sizeCanvas(); plot([], []);
  addEventListener('resize', () => { sizeCanvas(); if (!running) plot([], []); });

  const log = (t, cls = '') => { const L = $('ltLog'); L.innerHTML += `<div class="${cls}">${t}</div>`; L.scrollTop = L.scrollHeight; };
  FX.loadtest = async () => {
    if (running) return;
    running = true;
    const btn = $('ltRun'); btn.disabled = true; btn.textContent = 'firing…';
    $('ltLog').innerHTML = '';
    log('$ wrk -t8 -c400 -d6s https://bishal.local/');
    log('<span class="dim">Running 6s test @ https://bishal.local/ · 8 threads and 400 connections</span>');
    const lat = [], rps = [], N = 120, frame = reduced ? 0 : 50;
    let req = 0, limitAt = null;
    const samples = [];
    for (let i = 0; i < N; i++) {
      const ramp = Math.min(1, i / 25);
      let r = Math.round(1700 * ramp + (Math.random() - 0.5) * 160);
      if (limitAt != null) r = Math.min(r, 1500);
      const l = 4 + Math.random() * 2.2 + (Math.random() < 0.04 ? 6 : 0);
      rps.push(Math.max(0, r)); lat.push(l); samples.push(l);
      req = Math.min(10000, req + Math.round(r / 20));
      if (i === 84) { limitAt = i; log('429 · rate limiter engaged: "bishal politely asks you to slow down"', 'warn'); }
      if (i === 40) log('heap stable · gc pauses &lt; 1ms · coffee: holding', 'dim');
      const sorted = samples.slice().sort((a, b) => a - b);
      $('ltReq').textContent = req.toLocaleString();
      $('ltRps').textContent = r.toLocaleString();
      $('ltP50').textContent = sorted[Math.floor(sorted.length * 0.5)].toFixed(1) + 'ms';
      $('ltP99').textContent = sorted[Math.floor(sorted.length * 0.99)].toFixed(1) + 'ms';
      plot(lat, rps, limitAt);
      if (frame) await new Promise((r) => setTimeout(r, frame));
    }
    $('ltReq').textContent = '10,000';
    $('ltP99').textContent = '1 coffee';
    log('<b class="ok">✓ 10,000 requests · 0 errors · p99: 1 coffee ☕</b>');
    log('verdict: production-ready. would page again.', 'ok');
    btn.disabled = false; btn.textContent = 'run again';
    running = false;
  };
  $('ltRun').addEventListener('click', FX.loadtest);

  /* ═════════════ 5. keep-prod-alive ═════════════ */
  const TICKETS = [
    ['Team page fires 400 queries to load 400 people', 'batch'],
    ['GraphQL resolver hits the DB once per row', 'batch'],
    ['Nightly job reads records one at a time and takes 3 hours', 'batch'],
    ['A retried message overwrote newer data', 'idem'],
    ['Same event processed twice: two emails sent', 'idem'],
    ['Rerunning the import creates duplicates', 'idem'],
    ['Users still see their old name after editing it', 'cache'],
    ['Every pod rebuilds the same cache at 9 AM: stampede', 'cache'],
    ['Settings changed in one service, stale in another', 'cache'],
    ['Export fails because a slow service took 30s to answer', 'async'],
    ['One failed reminder stopped all the others', 'async'],
    ['Checkout waits on an analytics call', 'async'],
    ['Bad input saved halfway, then the request failed', 'validate'],
    ['Negative budget accepted, broke the roll-up', 'validate'],
    ['Creator field trusted from user input', 'validate'],
  ];
  const G = { on: false, up: 100, score: 0, t: 45, tickets: [], sel: null, timers: [] };
  const queue = $('gQueue'), idle = $('gIdle');
  $('gBest').textContent = localStorage.getItem('kpa-best') || 0;
  const hud = () => {
    $('gUptime').textContent = G.up.toFixed(1) + '%';
    $('gUptime').className = G.up > 90 ? 'ok' : G.up > 70 ? 'warn' : 'err';
    $('gScore').textContent = G.score; $('gTime').textContent = G.t + 's';
  };
  function spawn() {
    if (!G.on) return;
    if (G.tickets.length >= 5) { G.up -= 3; hud(); }
    else {
      const [text, fix] = TICKETS[Math.floor(Math.random() * TICKETS.length)];
      const life = Math.max(5000, 9000 - G.score * 250);
      const t = document.createElement('div');
      t.className = 'ticket'; t.draggable = true; t.tabIndex = 0;
      t.innerHTML = `<span class="sev mono">${Math.random() < 0.3 ? 'P1' : 'P2'}</span><span>${text}</span><i style="animation-duration:${life}ms"></i>`;
      t.dataset.fix = fix;
      const obj = { t, fix, timer: setTimeout(() => expire(obj), life) };
      t._obj = obj;
      t.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', ''); select(obj); });
      t.addEventListener('click', () => select(obj));
      t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(obj); } });
      queue.appendChild(t); G.tickets.push(obj);
    }
    G.timers.push(setTimeout(spawn, Math.max(900, 2200 - G.score * 60)));
  }
  function select(obj) {
    G.sel?.t.classList.remove('sel');
    G.sel = obj; obj.t.classList.add('sel');
  }
  function remove(obj, cls) {
    clearTimeout(obj.timer);
    G.tickets = G.tickets.filter((x) => x !== obj);
    if (G.sel === obj) G.sel = null;
    obj.t.classList.add(cls);
    setTimeout(() => obj.t.remove(), 350);
  }
  function expire(obj) { if (!G.on) return; remove(obj, 'expired'); G.up -= 6; hud(); if (G.up <= 0) end(); }
  function resolve(fix, binEl) {
    if (!G.on || !G.sel) return;
    const ok = G.sel.fix === fix;
    binEl.classList.add(ok ? 'hit-ok' : 'hit-bad');
    setTimeout(() => binEl.classList.remove('hit-ok', 'hit-bad'), 400);
    if (ok) { G.score++; G.up = Math.min(100, G.up + 1); remove(G.sel, 'solved'); }
    else { G.up -= 8; G.sel.t.classList.add('shake'); setTimeout(() => G.sel?.t.classList.remove('shake'), 400); }
    hud(); if (G.up <= 0) end();
  }
  document.querySelectorAll('.bin').forEach((b) => {
    b.addEventListener('click', () => resolve(b.dataset.fix, b));
    b.addEventListener('dragover', (e) => { e.preventDefault(); b.classList.add('over'); });
    b.addEventListener('dragleave', () => b.classList.remove('over'));
    b.addEventListener('drop', (e) => { e.preventDefault(); b.classList.remove('over'); resolve(b.dataset.fix, b); });
  });
  function end() {
    if (!G.on) return;
    G.on = false;
    G.timers.forEach(clearTimeout); G.timers = [];
    G.tickets.forEach((o) => { clearTimeout(o.timer); o.t.remove(); });
    G.tickets = [];
    G.up = Math.max(0, G.up);
    const bestScore = Math.max(G.score, +(localStorage.getItem('kpa-best') || 0));
    localStorage.setItem('kpa-best', bestScore); $('gBest').textContent = bestScore;
    const verdict = G.up >= 99 ? 'SLO met. You could take my pager.'
      : G.up >= 90 ? 'Solid shift. A couple of blips, nothing a postmortem can\'t fix.'
      : G.up > 0 ? 'Rough night. Everyone has one. Coffee, then retro.'
      : 'Prod is down. Don\'t worry: I\'ve already been paged.';
    idle.innerHTML = `<p class="mono"><b>${G.up > 0 ? 'shift over' : '503'}</b> · uptime ${G.up.toFixed(1)}% · ${G.score} resolved</p><p>${verdict}</p><button class="btn mono" id="gStart">another shift</button>`;
    idle.hidden = false;
    $('gStart').addEventListener('click', FX.play);
    hud();
  }
  FX.play = () => {
    if (G.on) return;
    Object.assign(G, { on: true, up: 100, score: 0, t: 45, tickets: [], sel: null });
    idle.hidden = true; hud();
    const clock = setInterval(() => { if (!G.on) return clearInterval(clock); G.t--; hud(); if (G.t <= 0) { clearInterval(clock); end(); } }, 1000);
    G.timers.push(setTimeout(spawn, 400));
  };
  $('gStart').addEventListener('click', FX.play);
})();
