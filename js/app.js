(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const STORE_KEY = 'devskills200.v1';
  const PREFS_KEY = 'devskills200.prefs';
  const STATUS = ['Not started', 'Learning', 'Mastered'];
  const VIEWS = ['skills', 'roadmap', 'progress'];
  const TITLES = { skills: 'All skills', roadmap: 'Roadmap', progress: 'Your progress' };
  const D = window.DEVSKILLS;

  // ---------- Storage ----------
  const read = (k, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fallback : v; }
    catch { return fallback; }
  };
  const write = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch { return false; }
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const dataOk = !!(D && Array.isArray(D.skills) && D.skills.length > 0);
  const TOTAL = dataOk ? D.skills.length : 0;
  const catById = {};
  const byCat = {};
  if (dataOk) {
    D.categories.forEach((c) => { catById[c.id] = c; byCat[c.id] = []; });
    D.skills.forEach((s) => byCat[s.cat].push(s));
  }

  const sanitize = (obj) => {
    const out = {};
    if (!obj || typeof obj !== 'object') return out;
    for (const k of Object.keys(obj)) {
      const id = Number(k), v = Number(obj[k]);
      if (Number.isInteger(id) && id >= 1 && id <= TOTAL && (v === 1 || v === 2)) out[id] = v;
    }
    return out;
  };
  let progress = sanitize(read(STORE_KEY, {}));
  const prefs = Object.assign({ theme: null, view: 'grid', onboarded: false }, read(PREFS_KEY, {}));
  const savePrefs = () => write(PREFS_KEY, prefs);
  const getS = (id) => progress[id] || 0;

  // ---------- Toast ----------
  const FX = window.FX || { setNum: (el, v) => { el.textContent = v; }, setText: (el, t) => { el.textContent = t; }, play() {}, confetti() {}, tilt() {}, reduced: () => false };
  const toastEl = $('toast');
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  const ICO_WRAP = (bg, inner) => `<svg class="tico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${bg}"/>${inner}</svg>`;
  const TICON = {
    ok: ICO_WRAP('#16a34a', '<path class="tchk" pathLength="1" d="M7 12.5l3.3 3.3L17 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'),
    learn: ICO_WRAP('#d97706', '<path d="M12 6.5a5.5 5.5 0 010 11z" fill="#fff"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#fff" stroke-width="1.8"/>'),
    info: ICO_WRAP('#64748b', '<circle cx="12" cy="12" r="4.5" fill="none" stroke="#fff" stroke-width="2"/>'),
    err: ICO_WRAP('rgba(255,255,255,.28)', '<path d="M12 7v6M12 16.5h.01" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>')
  };
  let toastTimer, toastOutTimer;
  function toast(msg, isError, kind) {
    clearTimeout(toastTimer); clearTimeout(toastOutTimer);
    toastEl.className = 'toast' + (isError ? ' err' : '');
    toastEl.setAttribute('role', isError ? 'alert' : 'status');
    toastEl.style.animation = 'none';
    toastEl.replaceChildren();
    toastEl.hidden = false;
    void toastEl.offsetWidth;
    toastEl.style.animation = '';
    requestAnimationFrame(() => {
      toastEl.innerHTML = (TICON[isError ? 'err' : (kind || 'ok')]) + '<span></span>';
      toastEl.lastChild.textContent = msg;
    });
    toastTimer = setTimeout(() => {
      toastEl.classList.add('out');
      toastOutTimer = setTimeout(() => { toastEl.hidden = true; toastEl.classList.remove('out'); }, FX.reduced() ? 0 : 220);
    }, isError ? 4200 : 2400);
  }

  // ---------- Theme ----------
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (document.documentElement.dataset.theme || (darkMQ.matches ? 'dark' : 'light')) === 'dark';
  function syncThemeBtn() {
    $('themeBtn').setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
    $('themeBtn').title = isDark() ? 'Switch to light theme' : 'Switch to dark theme';
  }
  function applyTheme(t) {
    if (t) {
      document.documentElement.dataset.theme = t;
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
        m.removeAttribute('media');
        m.setAttribute('content', t === 'dark' ? '#0f1117' : '#f6f7fb');
      });
    }
    syncThemeBtn();
  }
  applyTheme(prefs.theme);
  darkMQ.addEventListener('change', syncThemeBtn);
  $('themeBtn').addEventListener('click', () => {
    prefs.theme = isDark() ? 'light' : 'dark';
    savePrefs();
    applyTheme(prefs.theme);
  });

  // ---------- Progress helpers ----------
  function counts(list) {
    let m = 0, l = 0;
    list.forEach((s) => { const v = getS(s.id); if (v === 2) m++; else if (v === 1) l++; });
    return { m, l, n: list.length - m - l, total: list.length };
  }

  const MILESTONES = [25, 50, 75, 100];

  function setStatus(id, s, originEl) {
    const skill = D.skills[id - 1];
    if (!skill || ![0, 1, 2].includes(s)) return;
    const before = counts(D.skills).m;
    const rect = originEl && originEl.getBoundingClientRect ? originEl.getBoundingClientRect() : null;
    if (s === 0) delete progress[id]; else progress[id] = s;
    if (!write(STORE_KEY, progress)) toast('Could not save. Storage may be full or blocked.', true);
    updateSummary();
    if (s === 2) {
      const after = counts(D.skills).m;
      const cc = counts(byCat[skill.cat]);
      const catDone = cc.m === cc.total;
      const hit = MILESTONES.filter((t) => before < Math.ceil(TOTAL * t / 100) && after >= Math.ceil(TOTAL * t / 100)).pop();
      if (hit === 100) toast(`All ${TOTAL} mastered. Legend.`);
      else if (catDone && hit) toast(`${catById[skill.cat].name} complete. ${hit}% mastered overall.`);
      else if (catDone) toast(`${catById[skill.cat].name} complete. Outstanding.`);
      else if (hit) toast(`${hit}% of all skills mastered.`);
      else toast('Marked as Mastered');
      if (catDone || hit) {
        const x = rect ? rect.left + rect.width / 2 : undefined, y = rect ? rect.top + rect.height / 2 : undefined;
        FX.confetti({ x, y, count: hit ? 130 : 90, spread: hit ? 2.4 : 1.6, power: hit ? 1.15 : 1 });
        if (hit === 100) setTimeout(() => FX.confetti({ x: innerWidth * 0.25, y: innerHeight * 0.55, count: 80, spread: 1.8 }), 350);
        if (hit === 100) setTimeout(() => FX.confetti({ x: innerWidth * 0.75, y: innerHeight * 0.55, count: 80, spread: 1.8 }), 600);
      }
    } else if (s === 1) toast('Marked as Learning', false, 'learn');
    else toast('Back to Not started', false, 'info');
  }

  function updateSummary() {
    if (!dataOk) return;
    const c = counts(D.skills);
    FX.setNum($('sumMastered'), c.m);
    FX.setNum($('sumLearning'), c.l);
    FX.setNum($('sumLeft'), c.n);
    $('sumBarM').style.width = (c.m / TOTAL) * 100 + '%';
    $('sumBarL').style.width = (c.l / TOTAL) * 100 + '%';
  }

  // ---------- Skills view ----------
  const f = { q: '', cat: 'all', level: 'all', status: 'all' };

  function fillSelects() {
    const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    $('fCat').innerHTML = opt('all', 'All categories') + D.categories.map((c) => opt(c.id, c.name)).join('');
    $('fLevel').innerHTML = opt('all', 'All levels') + D.levels.map((l) => opt(l, l)).join('');
    $('fStatus').innerHTML = opt('all', 'Any status') + STATUS.map((s, i) => opt(String(i), s)).join('');
  }

  const filtersActive = () => f.q.trim() !== '' || f.cat !== 'all' || f.level !== 'all' || f.status !== 'all';

  function syncControls() {
    $('q').value = f.q;
    $('fCat').value = f.cat;
    $('fLevel').value = f.level;
    $('fStatus').value = f.status;
  }

  function syncHash() {
    const p = new URLSearchParams();
    if (f.q.trim()) p.set('q', f.q.trim());
    if (f.cat !== 'all') p.set('cat', f.cat);
    if (f.level !== 'all') p.set('level', f.level);
    if (f.status !== 'all') p.set('status', f.status);
    const qs = p.toString();
    history.replaceState(null, '', '#skills' + (qs ? '?' + qs : ''));
  }

  // Status icon: ring (not started), half ring (learning), filled ring + self-drawing check (mastered).
  // CSS picks the group from the nearest [data-s] and animates the swap.
  function ico() {
    return '<span class="ico" aria-hidden="true"><svg viewBox="0 0 20 20">' +
      '<circle class="g g0" cx="10" cy="10" r="6.5"/>' +
      '<g class="g g1"><circle cx="10" cy="10" r="6.5"/><path d="M10 3.5a6.5 6.5 0 010 13z" fill="currentColor" stroke="none"/></g>' +
      '<g class="g g2"><circle cx="10" cy="10" r="8.2" fill="currentColor" stroke="none" opacity=".16"/><path class="chk" pathLength="1" d="M5.8 10.4l2.8 2.8 5.6-6"/></g>' +
      '</svg></span>';
  }

  // Escape and wrap the matching part of the search term in <mark> so the eye lands on why a card matched.
  function hl(raw, q) {
    if (!q) return esc(raw);
    const lo = raw.toLowerCase();
    let out = '', i = 0, k;
    while ((k = lo.indexOf(q, i)) !== -1) {
      out += esc(raw.slice(i, k)) + '<mark>' + esc(raw.slice(k, k + q.length)) + '</mark>';
      i = k + q.length;
    }
    return out + esc(raw.slice(i));
  }

  function skillCard(s, q) {
    const c = catById[s.cat];
    const st = getS(s.id);
    const dots = [0, 1, 2].map((i) => `<i class="${i <= D.levels.indexOf(s.level) ? 'on' : ''}"></i>`).join('');
    const btns = [0, 1, 2].map((i) =>
      `<button type="button" data-s="${i}" aria-pressed="${st === i}" aria-label="${STATUS[i]}: ${esc(s.name)}">${ico()}<span class="lbl">${STATUS[i]}</span></button>`).join('');
    return `<li class="skill" style="--h:${c.hue}" data-id="${s.id}">
      <div class="skill-top"><span class="cat-chip"><i></i>${esc(c.name)}</span><span class="lvl"><span class="dots" aria-hidden="true">${dots}</span>${esc(s.level)}</span></div>
      <h3>${hl(s.name, q)}</h3>
      <p>${hl(s.desc, q)}</p>
      <div class="status" role="group" aria-label="Status for ${esc(s.name)}">${btns}</div>
    </li>`;
  }

  // First visit of a session: show skeleton cards briefly, then stagger the real cards in.
  const SKELETON_MS = 180;
  let coldStart = !FX.reduced(), reveal = false, lastKey = null;

  function renderSkills() {
    if (coldStart) {
      coldStart = false;
      setTimeout(() => { reveal = !FX.reduced(); renderSkills(); }, SKELETON_MS);
      return;
    }
    const q = f.q.trim().toLowerCase();
    const list = D.skills.filter((s) =>
      (f.cat === 'all' || s.cat === f.cat) &&
      (f.level === 'all' || s.level === f.level) &&
      (f.status === 'all' || getS(s.id) === Number(f.status)) &&
      (!q || `${s.name} ${s.desc} ${catById[s.cat].name}`.toLowerCase().includes(q)));

    const ul = $('skillList');
    ul.innerHTML = list.map((s) => skillCard(s, q)).join('');
    const key = list.length + ':' + (list[0] ? list[0].id : 0) + ':' + (list[list.length - 1] ? list[list.length - 1].id : 0);
    const changed = lastKey !== null && key !== lastKey;
    lastKey = key;
    if (reveal) {
      reveal = false;
      ul.querySelectorAll('.skill').forEach((li, i) => { if (i < 14) { li.style.setProperty('--i', i); li.classList.add('reveal'); } });
    }
    ul.setAttribute('aria-busy', 'false');
    $('emptyState').hidden = list.length > 0;
    ul.hidden = list.length === 0;
    FX.setText($('resultCount'), filtersActive()
      ? `Showing ${list.length} of ${TOTAL} skills`
      : `${TOTAL} skills`);
    // Staging: when the result set changes, the results area gently settles in.
    if (changed) FX.play(list.length ? ul : $('emptyState'), 'fx-stage');
    $('clearBtn').hidden = !filtersActive();
  }

  function setLayout(mode) {
    prefs.view = mode === 'list' ? 'list' : 'grid';
    savePrefs();
    $('skillList').classList.toggle('grid', prefs.view === 'grid');
    $('skillList').classList.toggle('list', prefs.view === 'list');
    $('gridBtn').setAttribute('aria-pressed', String(prefs.view === 'grid'));
    $('listBtn').setAttribute('aria-pressed', String(prefs.view === 'list'));
  }

  function clearFilters() {
    f.q = ''; f.cat = 'all'; f.level = 'all'; f.status = 'all';
    syncControls(); renderSkills(); syncHash();
    $('q').focus();
  }

  // ---------- Roadmap ----------
  const openCats = new Set();
  let roadInit = false;

  function barHtml(c) {
    return `<div class="bar" aria-hidden="true"><span class="bar-m" style="width:${(c.m / c.total) * 100}%"></span><span class="bar-l" style="width:${(c.l / c.total) * 100}%"></span></div>`;
  }

  function renderRoadmap() {
    if (!roadInit) { openCats.add(D.categories[0].id); roadInit = true; }
    $('roadmap').innerHTML = D.categories.map((c) => {
      const cnt = counts(byCat[c.id]);
      const stages = D.levels.map((lv) => {
        const items = byCat[c.id].filter((s) => s.level === lv);
        if (!items.length) return '';
        return `<div class="stage"><h3>${esc(lv)}</h3><ol class="path">${items.map((s) => {
          const st = getS(s.id);
          return `<li data-id="${s.id}" data-s="${st}"><span class="nm">${esc(s.name)}</span><button type="button" class="cycle" data-s="${st}" aria-label="${esc(s.name)}: ${STATUS[st]}. Change status">${ico()}<span class="lbl">${STATUS[st]}</span></button></li>`;
        }).join('')}</ol></div>`;
      }).join('');
      return `<details class="road-cat" style="--h:${c.hue}" data-cat="${c.id}"${openCats.has(c.id) ? ' open' : ''}>
        <summary><h2>${esc(c.name)}</h2><span class="meta" data-meta>${cnt.m}/${cnt.total}</span>${barHtml(cnt)}</summary>
        <div class="road-body"><p class="road-blurb">${esc(c.blurb)}</p>${stages}<a class="road-link" href="#skills?cat=${c.id}">View all ${esc(c.name)} skills →</a></div>
      </details>`;
    }).join('');
  }

  function refreshRoadCat(catId) {
    const d = document.querySelector(`.road-cat[data-cat="${catId}"]`);
    if (!d) return;
    const cnt = counts(byCat[catId]);
    FX.setNum(d.querySelector('[data-meta]'), `${cnt.m}/${cnt.total}`);
    const sp = d.querySelectorAll('summary .bar span');
    sp[0].style.width = (cnt.m / cnt.total) * 100 + '%';
    sp[1].style.width = (cnt.l / cnt.total) * 100 + '%';
  }

  // ---------- Progress view ----------
  const CIRC = 2 * Math.PI * 52;

  function renderProgress() {
    const c = counts(D.skills);
    const lenM = CIRC * (c.m / TOTAL);
    const lenL = CIRC * (c.l / TOTAL);
    const rm = $('ringM'), rl = $('ringL');
    rm.style.strokeDasharray = `${lenM} ${CIRC}`;
    rm.style.display = lenM ? '' : 'none';
    rl.style.strokeDasharray = `${lenL} ${CIRC}`;
    rl.style.strokeDashoffset = String(-lenM);
    rl.style.display = lenL ? '' : 'none';
    const pct = Math.round((c.m / TOTAL) * 100);
    FX.setNum($('ringPct'), pct + '%');
    $('ringImg').setAttribute('aria-label', `${c.m} of ${TOTAL} skills mastered, ${c.l} in progress`);
    FX.setNum($('stM'), c.m); FX.setNum($('stL'), c.l); FX.setNum($('stN'), c.n);
    FX.setText($('cheer'),
      c.m === TOTAL ? 'All 200 mastered. You legend.' :
      c.m + c.l === 0 ? 'Pick one skill and mark it “Learning” to begin.' :
      pct >= 75 ? 'Almost there. Finish strong.' :
      pct >= 40 ? 'Real momentum. Keep going.' :
      pct >= 10 ? 'Good start. Consistency beats intensity.' :
      'Every expert started right here.');

    $('catBars').innerHTML = D.categories.map((cat) => {
      const k = counts(byCat[cat.id]);
      return `<li><a href="#skills?cat=${cat.id}" style="--h:${cat.hue}" aria-label="${esc(cat.name)}: ${k.m} mastered, ${k.l} learning, ${k.total} total. View skills">
        <div class="row"><span>${esc(cat.name)}</span><span>${k.m} mastered · ${k.l} learning · ${k.total}</span></div>${barHtml(k)}</a></li>`;
    }).join('');

    renderNext();
  }

  function nextPicks() {
    const learning = D.skills.filter((s) => getS(s.id) === 1);
    const fresh = [];
    ['Beginner', 'Intermediate', 'Advanced'].forEach((lv) => {
      D.skills.forEach((s) => { if (s.level === lv && getS(s.id) === 0) fresh.push(s); });
    });
    return learning.concat(fresh).slice(0, 4);
  }

  function renderNext() {
    const picks = nextPicks();
    $('nextList').innerHTML = picks.length ? picks.map((s) => {
      const st = getS(s.id);
      return `<li data-id="${s.id}"><div class="nm">${esc(s.name)}<small>${esc(catById[s.cat].name)} · ${esc(s.level)}${st === 1 ? ' · in progress' : ''}</small></div>
        <button type="button" class="btn small secondary" data-go="${st + 1}" aria-label="${st === 0 ? 'Start learning' : 'Mark mastered'}: ${esc(s.name)}">${st === 0 ? 'Start learning' : 'Mark mastered'}</button></li>`;
    }).join('') : '<li><div class="nm">Nothing left. You have mastered every skill.</div></li>';
  }

  // ---------- Routing ----------
  let currentView = 'skills';
  function parseHash() {
    const raw = location.hash.slice(1);
    const [name, qs = ''] = raw.split('?');
    return { name: VIEWS.includes(name) ? name : 'skills', params: new URLSearchParams(qs) };
  }

  function route(focusMain) {
    const { name, params } = parseHash();
    currentView = name;
    VIEWS.forEach((v) => { $('view-' + v).hidden = v !== name; });
    document.querySelectorAll('.tab').forEach((a) => {
      if (a.dataset.view === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = `${TITLES[name]} — DevSkills 200`;
    if (dataOk) {
      if (name === 'skills') {
        const cat = params.get('cat'), lv = params.get('level'), st = params.get('status');
        f.q = params.get('q') || '';
        f.cat = catById[cat] ? cat : 'all';
        f.level = D.levels.includes(lv) ? lv : 'all';
        f.status = ['0', '1', '2'].includes(st) ? st : 'all';
        syncControls();
        renderSkills();
      }
      if (name === 'roadmap') renderRoadmap();
      if (name === 'progress') { renderProgress(); FX.play($('nextList'), 'fx-shine'); }
    }
    window.scrollTo(0, 0);
    if (focusMain) $('main').focus({ preventScroll: true });
  }
  addEventListener('hashchange', () => route(true));

  // ---------- Events ----------
  function bindEvents() {
    let t;
    $('q').addEventListener('input', (e) => {
      f.q = e.target.value;
      clearTimeout(t);
      t = setTimeout(() => { renderSkills(); syncHash(); }, 70);
    });
    $('q').addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('q').value) { e.preventDefault(); $('q').value = ''; f.q = ''; renderSkills(); syncHash(); }
    });
    $('filterForm').addEventListener('submit', (e) => e.preventDefault());
    [['fCat', 'cat'], ['fLevel', 'level'], ['fStatus', 'status']].forEach(([id, key]) => {
      $(id).addEventListener('change', (e) => { f[key] = e.target.value; renderSkills(); syncHash(); });
    });
    $('clearBtn').addEventListener('click', clearFilters);
    $('emptyClear').addEventListener('click', clearFilters);
    $('gridBtn').addEventListener('click', () => setLayout('grid'));
    $('listBtn').addEventListener('click', () => setLayout('list'));

    // Status buttons on skill cards (updated in place so focus is never lost)
    $('skillList').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-s]');
      if (!b) return;
      const li = b.closest('.skill');
      const id = Number(li.dataset.id), s = Number(b.dataset.s);
      if (getS(id) === s) return;
      // Visual state first (same frame as the tap), bookkeeping after.
      li.querySelectorAll('button[data-s]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.s) === s)));
      FX.play(b, 'fx-press');
      if (s === 2) FX.play(li, 'fx-glow');
      setStatus(id, s, b);
    });

    // Roadmap status cycle
    $('roadmap').addEventListener('click', (e) => {
      const b = e.target.closest('.cycle');
      if (!b) return;
      const li = b.closest('li');
      const id = Number(li.dataset.id);
      const next = (getS(id) + 1) % 3;
      li.dataset.s = next; b.dataset.s = next; b.querySelector('.lbl').textContent = STATUS[next];
      FX.play(b, 'fx-press');
      setStatus(id, next, b);
      b.setAttribute('aria-label', `${D.skills[id - 1].name}: ${STATUS[next]}. Change status`);
      refreshRoadCat(D.skills[id - 1].cat);
    });
    $('roadmap').addEventListener('toggle', (e) => {
      const d = e.target;
      if (d.matches && d.matches('.road-cat')) { d.open ? openCats.add(d.dataset.cat) : openCats.delete(d.dataset.cat); }
    }, true);

    // Up next
    $('nextList').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-go]');
      if (!b) return;
      const id = Number(b.closest('li').dataset.id);
      setStatus(id, Number(b.dataset.go), b);
      renderProgress();
      const again = $('nextList').querySelector(`li[data-id="${id}"] button`) || $('nextList').querySelector('button');
      (again || $('main')).focus();
    });

    // Data
    $('exportBtn').addEventListener('click', () => {
      const payload = { app: 'devskills200', version: 1, exportedAt: new Date().toISOString(), progress };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = `devskills200-progress-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Backup downloaded.');
    });
    $('importBtn').addEventListener('click', () => $('importFile').click());
    $('importFile').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        if (file.size > 1e6) throw new Error('too big');
        const data = JSON.parse(await file.text());
        if (!data || data.app !== 'devskills200' || typeof data.progress !== 'object') throw new Error('bad shape');
        progress = sanitize(data.progress);
        write(STORE_KEY, progress);
        updateSummary(); renderProgress();
        toast(`Imported ${Object.keys(progress).length} tracked skills.`);
      } catch {
        toast('That file isn’t a DevSkills backup.', true);
      }
    });
    // Delete data: explain, offer a backup, then remove it for real.
    $('resetBtn').addEventListener('click', () => {
      const c = counts(D.skills), n = c.m + c.l;
      $('confirmCount').textContent = n
        ? `You have ${n} tracked skill${n === 1 ? '' : 's'} (${c.m} mastered, ${c.l} learning).`
        : 'You have no tracked skills yet.';
      $('confirmSettings').checked = false;
      $('confirmDialog').showModal();
    });
    $('confirmExport').addEventListener('click', () => $('exportBtn').click());
    $('confirmDialog').addEventListener('close', () => {
      const dlg = $('confirmDialog'), ok = dlg.returnValue === 'confirm', all = $('confirmSettings').checked;
      dlg.returnValue = '';
      if (!ok) return;
      progress = {};
      try { localStorage.removeItem(STORE_KEY); } catch {}
      if (all) { try { localStorage.removeItem(PREFS_KEY); } catch {} location.reload(); return; }
      updateSummary(); renderProgress();
      toast('Deleted. Nothing is stored on this device now.', false, 'info');
    });

    // "/" focuses search
    addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (currentView !== 'skills' || document.querySelector('dialog[open]')) return;
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (/INPUT|SELECT|TEXTAREA/.test(tag)) return;
      e.preventDefault(); $('q').focus();
    });
  }

  // ---------- Onboarding ----------
  const STEPS = [
    ['Welcome to DevSkills 200', 'A curated list of 200 skills modern developers and IT pros lean on, from HTML to incident response.'],
    ['Track where you stand', 'Mark every skill Not started, Learning or Mastered. Progress is saved only on this device, never uploaded, and works offline.'],
    ['Find what to learn next', 'Search and filter, follow the Roadmap from beginner to advanced, and watch your Progress grow.']
  ];
  let obStep = 0;
  const ob = $('onboard');
  function drawStep() {
    $('obTitle').textContent = STEPS[obStep][0];
    $('obText').textContent = STEPS[obStep][1];
    $('obDots').innerHTML = STEPS.map((_, i) => `<li class="${i === obStep ? 'on' : ''}"></li>`).join('');
    $('obDots').setAttribute('aria-label', `Step ${obStep + 1} of ${STEPS.length}`);
    $('obNext').textContent = obStep === STEPS.length - 1 ? 'Get started' : 'Next';
  }
  function openOnboarding() { obStep = 0; drawStep(); if (!ob.open) ob.showModal(); }
  $('obNext').addEventListener('click', () => { if (obStep < STEPS.length - 1) { obStep++; drawStep(); } else ob.close(); });
  $('obSkip').addEventListener('click', () => ob.close());
  ob.addEventListener('close', () => { prefs.onboarded = true; savePrefs(); });
  $('helpBtn').addEventListener('click', openOnboarding);

  // ---------- Online / install ----------
  const syncOnline = () => { $('offlineBanner').hidden = navigator.onLine; };
  addEventListener('online', syncOnline);
  addEventListener('offline', syncOnline);

  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (standalone) { $('installCard').hidden = true; }
  else if (isIOS) $('installHelp').textContent = 'On iPhone or iPad: tap the Share button, then “Add to Home Screen”.';

  let deferredPrompt = null;
  const showInstall = (on) => { $('installBtn').hidden = !on; $('installBtn2').hidden = !on; };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; showInstall(true); });
  async function doInstall() {
    if (!deferredPrompt) return;
    const p = deferredPrompt;
    deferredPrompt = null; showInstall(false);
    p.prompt();
    const { outcome } = await p.userChoice;
    if (outcome === 'dismissed') toast('You can install later from your browser menu.');
  }
  $('installBtn').addEventListener('click', doInstall);
  $('installBtn2').addEventListener('click', doInstall);
  addEventListener('appinstalled', () => { showInstall(false); $('installCard').hidden = true; toast('DevSkills 200 installed.'); });

  // ---------- Service worker ----------
  if ('serviceWorker' in navigator) {
    // Only reload on controller change when an older worker was already in charge (an update),
    // never on the very first install.
    const hadController = !!navigator.serviceWorker.controller;
    addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('sw.js');
        const prompt = (w) => { $('updateBar').hidden = false; $('updateBtn').onclick = () => w.postMessage({ type: 'SKIP_WAITING' }); };
        if (reg.waiting && navigator.serviceWorker.controller) prompt(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) prompt(w); });
        });
        // Look for a new version when the app is reopened or comes back to the foreground.
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
        let reloaded = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!hadController || reloaded) return;
          reloaded = true; location.reload();
        });
      } catch (err) { console.warn('Service worker registration failed', err); }
    });
  }

  // ---------- Boot ----------
  syncOnline();
  if (!dataOk) {
    $('skillList').hidden = true;
    $('filterForm').hidden = true;
    document.querySelector('.summary').hidden = true;
    $('errorState').hidden = false;
    $('retryBtn').addEventListener('click', () => location.reload());
    $('view-roadmap').hidden = true; $('view-progress').hidden = true;
    return;
  }
  fillSelects();
  setLayout(prefs.view);
  bindEvents();
  FX.tilt($('skillList'));
  updateSummary();
  route(false);
  if (!prefs.onboarded) openOnboarding();
})();
