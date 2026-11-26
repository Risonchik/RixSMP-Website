'use strict';

// Keep the copyright year current, including a tab left open over New Year.
(() => {
  const yearLabel = document.getElementById('copyright-year');
  if (!yearLabel) return;
  let yearTimer;
  function syncYear() {
    clearTimeout(yearTimer);
    const now = new Date();
    yearLabel.textContent = String(now.getFullYear());
    const nextYear = new Date(now.getFullYear() + 1, 0, 1);
    // Bound the timer to avoid browser timeout overflow and handle clock changes.
    yearTimer = setTimeout(syncYear, Math.max(50, Math.min(60 * 60 * 1000, nextYear - now)));
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncYear(); });
  window.addEventListener('focus', syncYear);
  window.addEventListener('pageshow', syncYear);
  syncYear();
})();

const copyButton = document.getElementById('copy-ip');
const label = document.getElementById('ip-label');
const status = document.getElementById('copy-status');
let resetTimer;
function legacyCopy(text) {
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.className = 'sr-only';
  document.body.appendChild(field);
  field.select();
  field.setSelectionRange(0, text.length);
  try { return document.execCommand('copy'); }
  catch { return false; }
  finally { field.remove(); copyButton.focus({preventScroll:true}); }
}
copyButton.addEventListener('click', async () => {
  const ip = 'rixsmp.ru';
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(ip); copied = true;
    }
  } catch { /* use local-file fallback */ }
  if (!copied) copied = legacyCopy(ip);
  clearTimeout(resetTimer);
  if (copied) {
    label.textContent = 'СКОПИРОВАНО'; status.textContent = 'IP сервера скопирован.';
  } else {
    window.prompt('Скопируй IP сервера:', ip); status.textContent = 'IP сервера: ' + ip;
  }
  resetTimer = setTimeout(() => { label.textContent = 'RIXSMP.RU'; status.textContent = ''; }, 1800);
});

// Public status service. Cache both successes and errors across page reloads.
(() => {
  const API = 'https://api.mcsrvstat.us/3/rixsmp.ru';
  const KEY = 'rixsmp-status-v1';
  const TTL = 5 * 60 * 1000;
  const state = document.getElementById('server-state');
  const stateLabel = document.getElementById('server-state-label');
  const players = document.getElementById('server-players');
  const note = document.getElementById('monitor-note');
  if (!state || !stateLabel || !players || !note) return;
  let memory = null;
  let busy = false;
  let timer;
  function readCache() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && Number.isFinite(saved.time) && (!memory || saved.time > memory.time)) memory = saved;
    } catch { /* browser storage may be blocked */ }
    return memory;
  }
  function store(data) {
    memory = data;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* memory fallback */ }
  }
  function render(data) {
    state.dataset.state = data.state;
    stateLabel.textContent = ({online:'В сети',offline:'Не в сети',unknown:'Нет данных'})[data.state] || 'Нет данных';
    players.textContent = data.state === 'online' && Number.isInteger(data.count) && data.count >= 0 ?
      (Number.isInteger(data.max) && data.max > 0 ? `${data.count} / ${data.max}` : String(data.count)) : '—';
    note.textContent = data.state === 'unknown' ? 'Статус временно недоступен. Повторим через 5 минут.' :
      'Проверено в ' + new Date(data.time).toLocaleTimeString('ru-RU', {hour:'2-digit',minute:'2-digit'}) + ' · обновление раз в 5 минут';
  }
  function schedule(ms) {
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(refresh, Math.max(1000, ms));
  }
  async function refresh() {
    if (document.hidden || busy) return;
    const cached = readCache();
    if (cached && Date.now() >= cached.time && Date.now() - cached.time < TTL) {
      render(cached); schedule(TTL - (Date.now() - cached.time)); return;
    }
    busy = true;
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 8000);
    let result;
    try {
      const response = await fetch(API, {signal:ctrl.signal, credentials:'omit', referrerPolicy:'no-referrer'});
      if (!response.ok) throw new Error('Status API unavailable');
      const data = await response.json();
      if (typeof data.online !== 'boolean') throw new Error('Invalid status');
      result = {state:data.online ? 'online' : 'offline', count:data.players?.online, max:data.players?.max, time:Date.now()};
    } catch { result = {state:'unknown', time:Date.now()}; }
    finally { clearTimeout(timeout); busy = false; }
    store(result); render(result); schedule(TTL);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(timer); else refresh();
  });
  window.addEventListener('storage', (event) => { if (event.key === KEY && !document.hidden && !busy) refresh(); });
  refresh();
})();
