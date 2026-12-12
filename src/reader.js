import { t } from './locale.js';
import { cue, voice } from './audio.js';
import { receiver } from './puzzles.js';

const notes = () => ({
  log: [t('logTitle'),
    t('log')],
  pressure: [t('chartTitle'),
    t('chart')],
  routing: [t('wireTitle'),
    t('wire')],
});

const tapes = () => [
  t('tape0'),
  t('tape1'),
  t('tape2'),
];

// Keep pointer lock while reading. Esc is always reserved for the pause menu.
export function reader(state, unlock, transmit) {
  const panel = document.querySelector('#reader');
  const title = panel.querySelector('header'), text = panel.querySelector('p'),
    display = panel.querySelector('output'), keys = panel.querySelector('small');
  const radio = receiver();
  let page = '', ready = false;
  function close() {
    page = '';
    panel.hidden = true;
  }
  function draw() {
    if (page === 'code') {
      display.textContent = state.digits.map((v, i) => i === state.cursor ? '[' + v + ']' : ' ' + v + ' ').join(' ');
    } else {
      const bars = radio.strength;
      display.textContent = radio.mhz + t('meter') + '▮'.repeat(bars) + '·'.repeat(12 - bars);
      text.textContent = bars === 12 ? t('stable') :
        [t('low'), t('high'),
          t('final')][radio.channel];
    }
  }
  let track = 0;
  function open(id, refresh = false) {
    page = id;
    panel.hidden = false;
    panel.classList.toggle('display', !notes()[id]);
    display.textContent = '';
    if (notes()[id]) {
      if (id === 'log') state.readLog();
      [title.textContent, text.textContent] = notes()[id];
      keys.textContent = t('close');
      if (!refresh) cue('paper');
    } else if (id === 'tape') {
      title.textContent = t('buffer') + (track + 1);
      text.textContent = tapes()[track];
      keys.textContent = track < 2 ? t('next') : t('send');
    } else if (id === 'code') {
      title.textContent = t('clock');
      text.textContent = t('return');
      keys.textContent = t('digits');
      draw();
    } else {
      title.textContent = t('scan') + (radio.channel + 1) + t('three');
      keys.textContent = t('dial');
      draw();
    }
  }
  function key(code, repeat) {
    const dx = Number(['KeyD','ArrowRight'].includes(code)) - Number(['KeyA','ArrowLeft'].includes(code));
    const dy = Number(['KeyW','ArrowUp'].includes(code)) - Number(['KeyS','ArrowDown'].includes(code));
    const enter = code === 'KeyE' && !repeat;
    if (code === 'KeyQ' || (enter && notes()[page])) return close();
    if (page === 'code') {
      if (dx || dy) {
        state.dial(dx, dy);
        cue('click');
        draw();
      } else if (enter) {
        if (state.unlock()) {
          close();
          unlock(0);
        } else {
          text.textContent = t('wrong');
          cue('relay');
        }
      }
    } else if (page === 'radio') {
      if (dx) {
        radio.tune(dx);
        cue('tune', radio.strength);
        draw();
      } else if (enter) {
        track = radio.channel;
        if (!radio.lock()) {
          text.textContent = t('weak');
          cue('relay');
          return;
        }
        ready = track === 2;
        open('tape');
        voice(track === 2 ? 107 : 138, track !== 1);
      }
    } else if (page === 'tape' && enter) {
      if (ready) {
        close();
        transmit();
      } else open('radio');
    }
  }
  return { open, key, refresh() { if (page) open(page, true); }, get active() { return Boolean(page); } };
}
