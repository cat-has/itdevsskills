(() => {
  'use strict';

  const STORE_KEY = 'daybreak.v1';
  const THEME_KEY = 'daybreak.theme';
  const $ = (id) => document.getElementById(id);

  // ---------- Storage ----------
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const load = () => {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || { days: {} }; }
    catch { return { days: {} }; }
  };
  let state = load();
  const save = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch { toast('Could not save. Storage may be full or blocked.'); }
  };
  const day = (key = todayKey()) => (state.days[key] ||= { intention: '', tasks: [] });

  // ---------- Helpers ----------
  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2600);
  }
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
  const fmtDate = (key) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  };

  // ---------- Theme ----------
  function applyTheme(t) {
    if (t) document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
  }
  try { applyTheme(localStorage.getItem(THEME_KEY)); } catch {}
  $('themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch {}
  });

  // ---------- Today view ----------
  function renderToday() {
    const d = new Date();
    $('todayDate').textContent = fmtDate(todayKey());
    const h = d.getHours();
    $('greeting').textContent = h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';

    const data = day();
    const input = $('intentionInput');
    if (document.activeElement !== input) input.value = data.intention;

    const list = $('taskList');
    list.textContent = '';
    data.tasks.forEach((t) => {
      const li = document.createElement('li');
      li.className = 'task' + (t.done ? ' done' : '');
      li.innerHTML = '<label><input type="checkbox"><span class="text"></span></label><button class="del" type="button">×</button>';
      const cb = li.querySelector('input');
      cb.checked = t.done;
      cb.addEventListener('change', () => { t.done = cb.checked; save(); renderToday(); if (t.done) toast('Nicely done.'); });
      li.querySelector('.text').textContent = t.text;
      const del = li.querySelector('.del');
      del.setAttribute('aria-label', `Delete task: ${t.text}`);
      del.addEventListener('click', () => {
        data.tasks = data.tasks.filter((x) => x.id !== t.id);
        save(); renderToday(); toast('Task deleted.');
      });
      list.appendChild(li);
    });

    const total = data.tasks.length;
    const done = data.tasks.filter((t) => t.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    $('progressFill').style.width = pct + '%';
    document.querySelector('.progress-bar').setAttribute('aria-valuenow', pct);
    $('progressText').textContent = total
      ? (done === total ? `All ${total} done. Well played.` : `${done} of ${total} done`)
      : 'No tasks yet';
    $('emptyState').hidden = total > 0;
  }

  $('intentionForm').addEventListener('submit', (e) => {
    e.preventDefault();
    day().intention = $('intentionInput').value.trim();
    save();
    toast(day().intention ? 'Intention set.' : 'Intention cleared.');
  });

  $('taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('taskInput'), err = $('taskError');
    const text = input.value.trim();
    if (!text) {
      err.textContent = 'Type a task first.'; err.hidden = false;
      input.setAttribute('aria-invalid', 'true'); input.focus();
      return;
    }
    err.hidden = true; input.removeAttribute('aria-invalid');
    day().tasks.push({ id: uid(), text, done: false });
    input.value = '';
    save(); renderToday(); input.focus();
  });

  // ---------- History ----------
  function renderHistory() {
    const list = $('historyList');
    list.textContent = '';
    const keys = Object.keys(state.days)
      .filter((k) => state.days[k].tasks.some((t) => t.done))
      .sort().reverse();
    keys.forEach((k) => {
      const d = state.days[k];
      const li = document.createElement('li');
      const done = d.tasks.filter((t) => t.done).length;
      const title = document.createElement('div'); title.className = 'day'; title.textContent = fmtDate(k);
      li.appendChild(title);
      if (d.intention) { const i = document.createElement('div'); i.className = 'intent'; i.textContent = `“${d.intention}”`; li.appendChild(i); }
      const c = document.createElement('div'); c.className = 'count'; c.textContent = `${done} of ${d.tasks.length} tasks done`;
      li.appendChild(c);
      list.appendChild(li);
    });
    $('historyEmpty').hidden = keys.length > 0;
  }

  // ---------- Routing ----------
  const views = ['today', 'history', 'about'];
  function route() {
    const name = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    views.forEach((v) => { $('view-' + v).hidden = v !== name; });
    document.querySelectorAll('.tab').forEach((a) => {
      if (a.dataset.view === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (name === 'today') renderToday();
    if (name === 'history') renderHistory();
    document.title = `${name[0].toUpperCase() + name.slice(1)} — Daybreak`;
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { route(); $('main').focus(); });

  // ---------- Online / offline ----------
  const syncOnline = () => { $('offlineBanner').hidden = navigator.onLine; };
  addEventListener('online', syncOnline);
  addEventListener('offline', syncOnline);

  // ---------- Install ----------
  let deferredPrompt;
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferredPrompt = e; $('installBtn').hidden = false;
  });
  $('installBtn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null; $('installBtn').hidden = true;
  });
  addEventListener('appinstalled', () => { $('installBtn').hidden = true; toast('Daybreak installed.'); });

  // ---------- Reminders ----------
  function syncNotify() {
    const s = $('notifyStatus'), b = $('notifyBtn');
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      s.textContent = 'Reminders aren\'t supported in this browser.'; b.disabled = true; return;
    }
    if (Notification.permission === 'granted') { s.textContent = 'Reminders are on.'; b.textContent = 'Send a test reminder'; }
    else if (Notification.permission === 'denied') { s.textContent = 'Blocked. Change this in your browser\'s site settings.'; b.disabled = true; }
    else s.textContent = '';
  }
  $('notifyBtn').addEventListener('click', async () => {
    if (Notification.permission !== 'granted') {
      const r = await Notification.requestPermission();
      syncNotify();
      if (r !== 'granted') return;
    }
    const reg = await navigator.serviceWorker.ready;
    reg.showNotification('Daybreak', {
      body: 'What is your one intention for today?',
      icon: 'icons/icon-192.png', badge: 'icons/icon-96.png', tag: 'daily-intention',
      data: { url: './#today' }
    });
  });

  // ---------- Clear data ----------
  $('clearBtn').addEventListener('click', () => $('confirmDialog').showModal());
  $('confirmDialog').addEventListener('close', () => {
    if ($('confirmDialog').returnValue === 'confirm') {
      state = { days: {} }; save(); renderToday(); renderHistory(); toast('All data cleared.');
    }
  });

  // ---------- Service worker + updates ----------
  if ('serviceWorker' in navigator) {
    addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('sw.js');
        const prompt = (w) => { $('updateBar').hidden = false; $('updateBtn').onclick = () => w.postMessage({ type: 'SKIP_WAITING' }); };
        if (reg.waiting && navigator.serviceWorker.controller) prompt(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          w.addEventListener('statechange', () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) prompt(w);
          });
        });
        let reloaded = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
      } catch (err) { console.warn('Service worker registration failed', err); }
    });
  }

  syncOnline(); syncNotify(); route();
})();
