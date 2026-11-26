'use strict';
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
