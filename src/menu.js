import { language, switchLanguage, t } from './locale.js';
import { normal, hardcore } from './difficulty.js';
import { chapterTwoOpen } from './chapters.js';
import { resetAudio, soundOn, checkAudio, audioReady } from './audio.js';

const $ = id => document.getElementById(id);

export function menus(screen, { begin, home, refreshWorld, objective }) {
  const settings = $('settings'), broadcast = $('broadcast'), start = $('start');
  let page = 'intro', selected = normal, muted = false, status = '', attempt = 0;
  let storage;

  function render() {
    const intro = page === 'intro', hard = selected === hardcore;
    const gate = page === 'broadcast';
    document.documentElement.lang = $('language').value = language;
    $('view').setAttribute('aria-label', t('scene'));
    document.querySelectorAll('[data-text]').forEach(el => el.textContent = t(el.dataset.text));
    document.querySelector('article').hidden = gate || !settings.hidden;
    $('modes').hidden = !intro;
    $('home').hidden = intro || page === 'paused';
    const open = chapterTwoOpen();
    $('chapterTwo').hidden = !open || (!intro && page !== 'end');
    $('chapterTwo').textContent = t('chapterTwo');
    $('chapterHint').hidden = !(intro && !open) && !(page === 'end' && storage !== 'localStorage');
    $('chapterHint').textContent = t(intro ? 'unlockHint' : open ? 'sessionUnlock' : 'storageError');
    $('options').textContent = t(gate ? 'home' : settings.hidden ? 'settings' : 'back');
    for (const id of ['ru', 'en']) $(id).setAttribute('aria-pressed', String(language === id));
    for (const level of [normal, hardcore]) {
      $(level.id).disabled = !intro;
      $(level.id).setAttribute('aria-pressed', String(selected === level));
    }
    $('assist').disabled = hard;
    $('assist').hidden = hard;
    $('assist').nextElementSibling.textContent = t(hard ? 'noHints' : 'assist');
    $('hardRules').hidden = !hard;
    $('sound').setAttribute('aria-pressed', String(!muted));
    $('sound').textContent = t(muted ? 'soundOff' : 'soundOn');
    start.textContent = t(({ paused: 'resume', dead: 'restart', end: 'again' })[page] || 'start');
    $('caption').textContent = intro ? t(hard ? 'hardInfo' : 'normalInfo') : gate ? '' : objective(page);
    $('menu').classList.toggle('dead', page === 'dead');
    broadcast.hidden = !gate;
    if (gate) {
      $('audioStatus').textContent = status ? t(status) : '';
      $('enable').hidden = !muted && status !== 'unheard';
      $('ready').setAttribute('aria-disabled', String(muted || !audioReady()));
    }
    screen.refresh();
  }
  function show(next, saved) {
    if (next === 'end') storage = saved;
    page = next;
    settings.hidden = true;
    render();
  }
  function change(value) {
    switchLanguage(value);
    refreshWorld();
    render();
  }
  $('language').onchange = event => change(event.target.value);
  for (const id of ['ru', 'en']) $(id).onclick = () => change(id);
  for (const level of [normal, hardcore]) $(level.id).onclick = () => {
    if (page !== 'intro') return;
    selected = level;
    render();
  };
  $('sound').onclick = () => {
    muted = !muted;
    soundOn(!muted);
    render();
  };
  function goHome() {
    if (page === 'paused' || $('menu').hidden) return;
    attempt++;
    resetAudio();
    home();
    show('intro');
  }
  $('home').onclick = goHome;
  $('chapterTwo').onclick = () => {
    if (!settings.hidden || $('menu').hidden || !['intro', 'end'].includes(page)) return;
    if (chapterTwoOpen()) location.assign('./below.html');
    else render();
  };
  window.addEventListener('pageshow', () => { if (!$('menu').hidden) render(); });
  window.addEventListener('storage', () => { if (!$('menu').hidden) render(); });
  $('options').onclick = () => {
    if (page === 'broadcast') return goHome();
    settings.hidden = !settings.hidden;
    render();
  };

  async function testSound() {
    const ticket = ++attempt;
    const ok = await checkAudio();
    if (ticket !== attempt || page !== 'broadcast') return;
    status = ok ? 'checkAudio' : 'unheard';
    render();
  }
  $('enable').onclick = () => {
    if (page !== 'broadcast') return;
    muted = false;
    soundOn(true);
    testSound();
  };
  $('ready').onclick = () => {
    if (page !== 'broadcast' || $('menu').hidden) return;
    if (muted || !audioReady()) {
      status = muted ? 'muted' : 'unheard';
      render();
      return;
    }
    attempt++;
    page = 'running';
    broadcast.hidden = true;
    begin(selected);
  };
  start.onclick = () => {
    if ($('menu').hidden || !settings.hidden || page === 'broadcast') return;
    if (page === 'paused') return begin(selected);
    resetAudio();
    if (selected === normal) {
      page = 'running';
      return begin(selected);
    }
    status = muted ? 'muted' : '';
    show('broadcast');
    if (!muted) testSound();
  };
  broadcast.style.setProperty('--static', $('noise').style.backgroundImage);
  show('intro');
  start.disabled = false;
  return {
    show,
    get waiting() { return page === 'broadcast'; },
    escape() {
      if (page === 'broadcast') goHome();
      else if (!settings.hidden) show(page);
    },
  };
}
