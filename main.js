(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const LINKEDIN = 'https://www.linkedin.com/in/bishal-agarwal-b55521172';

  /* ───────── intro: typed curl, then the JSON, then a live shell ───────── */
  const intro = 'curl -si localhost:8080/api/v1/whoami';
  const cmdEl = $('cmd'), resp = $('resp'), shell = $('shell'), input = $('in'), out = $('out');
  const scroller = $('termScroll');

  let opened = false;
  const openShell = () => {
    if (opened) return;
    opened = true;
    $('introCaret')?.remove();
    shell.hidden = false;
    print('<span class="dim">Connected. This shell is interactive. Type <b class="ok">help</b>.</span>');
  };
  if (reduced) { cmdEl.textContent = intro; resp.hidden = false; openShell(); }
  else {
    let i = 0;
    const tick = () => {
      cmdEl.textContent = intro.slice(0, ++i);
      if (i < intro.length) setTimeout(tick, 30 + Math.random() * 40);
      else setTimeout(() => { resp.hidden = false; setTimeout(openShell, 500); }, 350);
    };
    setTimeout(tick, 500);
  }

  /* ───────── output helpers ───────── */
  function print(html, cls = '') {
    const d = document.createElement('div');
    d.className = 'line ' + cls;
    d.innerHTML = html;
    out.appendChild(d);
    scroller.scrollTop = scroller.scrollHeight;
    return d;
  }
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });

  async function progress(label, ms = 900) {
    const line = print(`${label} <span class="progress">[          ]</span>`);
    const bar = line.querySelector('.progress');
    for (let i = 1; i <= 10; i++) {
      await sleep(ms / 10);
      bar.textContent = '[' + '#'.repeat(i) + ' '.repeat(10 - i) + ']';
    }
  }

  /* ───────── commands ───────── */
  const sections = { play: 'play', game: 'play', loadtest: 'loadtest', city: 'metrics', metrics: 'metrics', shipped: 'services', services: 'services', how: 'how',
    career: 'deployments', deployments: 'deployments', stack: 'stack', health: 'stack',
    education: 'config', config: 'config', jobs: 'jobs', leadership: 'jobs' };

  const C = {
    help: () => print(
`<span class="ok">available commands</span>
  whoami            who is this
  ls [shipped]      list sections / things I built
  cd &lt;section&gt;      jump to a section (try: cd how)
  git log           career, as commits
  stats             2026 by the numbers
  stack             health-check my stack
  contact           how to reach me
  sudo hire bishal  ...you know what this does
  page-me           simulate a 2 AM incident
  play              start a 45s on-call shift (game)
  loadtest          fire 10,000 requests at me
  oncall            toggle after-dark mode
  city · trace      2026 as a skyline · this page as a request
  clear             clear the screen
<span class="dim">↑/↓ history · tab to complete · there may be undocumented commands</span>`),

    whoami: () => print(
`Bishal Agarwal, Senior Software Engineer @ Lyearn
I write backend code that nobody sees and everybody breaks.
<span class="dim">Spring Boot · GraphQL · Kafka · Couchbase · Redis · NIT Trichy '22</span>`),

    ls: (args) => {
      if (args[0] === 'shipped' || args[0] === '~/shipped')
        return print('<span class="ok">okrs/</span>  <span class="ok">project-management/</span>  <span class="ok">productivity-analytics/</span>\n<span class="ok">org-sync/</span>  <span class="ok">compliance/</span>  <span class="ok">platform/</span>');
      if (args[0] === '-a' || args[0] === '-la')
        return print('README.md  metrics/  shipped/  how/  career/  stack/  education/  leadership/\n<span class="dim">.on-call  .coffee  .unpushed-side-project</span>');
      print('README.md  metrics/  shipped/  how/  career/  stack/  education/  leadership/');
    },

    cd: (args) => {
      const t = (args[0] || '').replace(/[~/.]/g, '');
      if (!t) return print('<span class="dim">you are already home.</span>');
      if (!sections[t]) return print(`cd: no such section: ${esc(t)}`, 'err');
      print(`<span class="dim">→ /${t}</span>`); go(sections[t]);
    },

    cat: (args) => {
      const f = (args[0] || '').toLowerCase();
      if (f.startsWith('readme')) return C.whoami();
      if (f === '.coffee') return C.coffee();
      if (f === '.on-call') return print('rotation: always\nescalation: also bishal');
      if (f === '.unpushed-side-project') return print('cat: permission denied (it\'s not ready yet)', 'err');
      if (sections[f.replace('/', '')]) return C.cd([f]);
      print(`cat: ${esc(f || '')}: no such file`, 'err');
    },

    'git': (args) => {
      if (args[0] === 'blame') return print('every line: <span class="ok">bishal</span> <span class="dim">(and he\'d do it again)</span>');
      if (args[0] === 'push' && args.includes('--force')) return print('remote: rejected. bishal reviews force-pushes personally.', 'err');
      if (args[0] !== 'log') return print(`git: '${esc(args[0] || '')}' is not something I'll run on prod`, 'err');
      print(
`<span class="warn">a1c0ffee</span> <span class="ok">(HEAD -> main)</span> feat: Senior Software Engineer @ Lyearn <span class="dim">· Dec 2025</span>
<span class="warn">3f2b9a11</span> refactor: legacy → React, survived <span class="dim">· Imarticus · 2023–2025</span>
<span class="warn">7d4e0c2a</span> feat: Full Stack Developer @ Imarticus Learning <span class="dim">· Jan 2023</span>
<span class="warn">b8e1f6d3</span> chore: graduate NIT Trichy <span class="dim">· Jun 2022</span>
<span class="warn">5a9c3e70</span> feat: photo-eligibility API, 100% tests passing @ Wipro <span class="dim">· 2021</span>
<span class="warn">c41d2b88</span> feat: SCADA telemetry, the oil-well kind @ ONGC <span class="dim">· 2019</span>
<span class="warn">0e7f1a5b</span> lead: VP, AIESEC, 12-person team <span class="dim">· 2019</span>
<span class="warn">00000001</span> init: hello world <span class="dim">· Chennai</span>`);
    },

    stats: () => print(
`commits (2026)  <span class="ok">1,044</span>
PRs merged      <span class="ok">224</span>
busiest day     Thursday (169)
peak month      June (110)
commits 00–05h  29 <span class="dim">← the 2 AM thing is real</span>`),

    stack: async () => {
      for (const [k, v] of [['java', 3], ['spring-boot', 8], ['graphql', 14], ['kafka', 6], ['couchbase', 4], ['redis', 1]]) {
        await sleep(140);
        print(`${k.padEnd(13)} <span class="ok">UP</span>  <span class="dim">${Math.max(1, Math.round(v * (0.7 + Math.random() * 0.6)))}ms</span>`);
      }
      print('<span class="dim">all systems nominal. (this is when you should worry)</span>');
    },

    contact: () => print(`linkedin  <a href="${LINKEDIN}" target="_blank" rel="noopener">linkedin.com/in/bishal-agarwal</a>\n<span class="dim">or: sudo hire bishal</span>`),
    linkedin: () => { window.open(LINKEDIN, '_blank', 'noopener'); print('opening linkedin…', 'ok'); },

    sudo: async (args) => {
      const what = args.join(' ');
      if (!/^hire\s+bishal/.test(what)) return print(`sudo: ${esc(what) || 'nothing'}: nice try`, 'err');
      print('[sudo] password for recruiter: ********');
      await sleep(500);
      await progress('checking references    ', 700);
      await progress('running integration tests', 700);
      print('✓ 1,044 commits verified   ✓ on-call tested   ✓ leaves PR comments', 'ok');
      await sleep(300);
      print(`<b class="ok">access granted.</b> next step: <a href="${LINKEDIN}" target="_blank" rel="noopener">say hi on LinkedIn →</a>`);
    },

    'page-me': () => incident(),
    incident: () => incident(),
    ack: () => ack(),

    coffee: () => print('HTTP/1.1 <span class="warn">418 I\'m a teapot</span>\nThe server refuses to brew coffee. Bishal does not.'),
    brew: () => C.coffee(),
    rm: (args) => args.join(' ').includes('-rf')
      ? print('rm: refusing to delete prod. request denied by bishal (CODEOWNER).', 'err')
      : print('rm: what did that file ever do to you?', 'err'),
    exit: () => print('there is no exit. only on-call.', 'warn'),
    vim: () => print('you are now trapped in vim. (just kidding. type :q, or anything really)'),
    ':q': () => print('see? you made it out.', 'ok'),
    ping: () => print('PONG <span class="dim">· bishal responds faster than the p99</span>'),
    date: () => print(new Date().toString()),
    uptime: () => print('up ' + $('uptime').textContent + ' since graduation · load average: 0.42, 0.69, 1.337'),
    echo: (args) => print(esc(args.join(' '))),
    history: () => print(hist.map((h, i) => `${String(i + 1).padStart(4)}  ${esc(h)}`).join('\n') || '<span class="dim">empty</span>'),
    clear: () => { out.innerHTML = ''; },
    hello: () => print('hi 👋  type <b class="ok">help</b>'),
    hi: () => C.hello(),
  };
  C.curl = () => print('<span class="dim">you already called /whoami. scroll up.</span>');
  C.loadtest = () => { print('firing 10,000 requests… <span class="dim">(scroll to /loadtest)</span>'); go('loadtest'); setTimeout(() => window.FX.loadtest(), 600); };
  C.wrk = C.loadtest;
  C.play = () => { print('starting your on-call shift… good luck.'); go('play'); setTimeout(() => window.FX.play(), 700); };
  C.oncall = () => print(window.FX.night() ? '☾ on-call mode on. the pager is yours.' : '☀ off duty. go to sleep.', 'warn');
  C.night = C.oncall;
  C.city = () => { print('rendering 2026 as a skyline…'); go('metrics'); };
  C.trace = () => print('this page is a request. scroll and watch the trace fill in →\n<span class="dim">trace id: ' + document.getElementById('trId').textContent + '</span>');
  C.man = C.help;

  /* ───────── incident mode ───────── */
  let incidentAt = null;
  const banner = $('incident');
  function incident() {
    if (incidentAt) return print('already on fire. type <b>ack</b>.', 'warn');
    incidentAt = Date.now();
    document.body.classList.add('incident');
    banner.hidden = false; banner.classList.remove('resolved');
    $('incMsg').textContent = 'prod is on fire. pager → bishal.';
    $('statusText').textContent = '503';
    document.querySelectorAll('.up').forEach((e) => { e.dataset.was = e.textContent; e.textContent = 'DOWN'; });
    print('📟 <b class="err">PAGE: P1, api latency p99 &gt; 30s, error rate 42%</b>');
    print('<span class="dim">it\'s 02:07. you are bishal now. type</span> <b>ack</b>');
  }
  async function ack() {
    if (!incidentAt) return print('nothing to ack. enjoy the quiet.', 'ok');
    print('ack’d. opening laptop with one eye open…');
    await sleep(500);
    await progress('reading logs           ', 900);
    print('found it: <span class="warn">a cache that never expires</span>');
    await progress('shipping hotfix        ', 900);
    const secs = Math.max(1, Math.round((Date.now() - incidentAt) / 1000));
    document.body.classList.remove('incident');
    document.querySelectorAll('.up').forEach((e) => { if (e.dataset.was) e.textContent = e.dataset.was; });
    $('statusText').textContent = '200 OK';
    banner.classList.add('resolved');
    $('incMsg').textContent = `resolved in ${secs}s. postmortem: it was the cache. it's always the cache (or DNS).`;
    print(`<b class="ok">✓ resolved in ${secs}s.</b> back to sleep.`);
    incidentAt = null;
    setTimeout(() => { if (!incidentAt) banner.hidden = true; }, 6000);
  }

  /* ───────── input handling ───────── */
  const hist = [];
  let hIdx = 0;
  async function run(raw) {
    const line = raw.trim();
    print(`<span class="prompt">recruiter@bishal:~$</span> ${esc(line)}`, 'echo');
    if (!line) return;
    hist.push(line); hIdx = hist.length;
    const [name, ...args] = line.split(/\s+/);
    const fn = C[name.toLowerCase()];
    if (fn) await fn(args);
    else print(`command not found: ${esc(name)}. <span class="dim">try</span> <b class="ok">help</b>`, 'err');
  }

  input.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter') {
      const v = input.value; input.value = '';
      input.disabled = true; await run(v); input.disabled = false; input.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault(); if (hIdx > 0) input.value = hist[--hIdx];
    } else if (e.key === 'ArrowDown') {
      e.preventDefault(); hIdx = Math.min(hist.length, hIdx + 1); input.value = hist[hIdx] || '';
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const v = input.value;
      const pool = v.startsWith('cd ') ? Object.keys(sections).map((s) => 'cd ' + s)
        : ['help', 'whoami', 'ls', 'cd', 'git log', 'stats', 'stack', 'contact', 'sudo hire bishal', 'page-me', 'ack', 'play', 'loadtest', 'oncall', 'city', 'trace', 'clear', 'history'];
      const hit = pool.filter((c) => c.startsWith(v));
      if (hit.length === 1) input.value = hit[0];
      else if (hit.length > 1) print(hit.join('  '), 'dim');
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault(); C.clear();
    }
  });
  document.querySelector('.terminal').addEventListener('click', () => { if (!shell.hidden && !getSelection().toString()) input.focus({ preventScroll: true }); });
  $('hints').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (!opened) { cmdEl.textContent = intro; resp.hidden = false; openShell(); }
    await run(b.dataset.cmd); input.focus({ preventScroll: true });
  });

  /* ───────── status bar uptime, health jitter, year ───────── */
  const since = new Date('2022-06-01T00:00:00+05:30');
  const fmt = () => {
    const s = Math.floor((Date.now() - since) / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    $('uptime').textContent = `${Math.floor(s / 86400)}d ${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  };
  fmt(); setInterval(fmt, 1000);

  const lats = [...document.querySelectorAll('.lat[data-base]')];
  const ping = () => lats.forEach((el) => {
    const b = +el.dataset.base * (incidentAt ? 900 : 1);
    el.textContent = Math.max(1, Math.round(b + (Math.random() - 0.5) * b * 0.6)) + 'ms';
  });
  ping(); if (!reduced) setInterval(ping, 2000);

  $('yr').textContent = new Date().getFullYear();

  // Console easter egg for the engineers who open devtools.
  console.log('%c$ whoami\n%cBishal Agarwal, backend engineer. If you\'re reading this, we should talk: ' + LINKEDIN,
    'color:#34d399;font:600 14px monospace', 'color:#7b8a9c;font:12px monospace');
})();
