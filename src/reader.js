import { cue, voice } from './audio.js';
import { receiver } from './puzzles.js';

const notes = {
  log: ['RELAY 07   /   NIGHT SHIFT     ·     M. VALE',
    '02:10   My voice on the return line. “Relay Seven, are you there?” I hadn’t touched the mic.\n\n02:17   I said it. Word for word. The shape outside mouthed it with me.\n\n02:19   Pulled all three fuses. Hid one behind the stacks. Set its lock to the time I HEARD the call, not when I made it.'],
  pressure: ['PUMP HOUSE   /   PRESSURE CHART',
    'Use the wheels on the rear wall. One turn per stroke.\n\nOpen the BLEED to clear the line. Give it TWO strokes of FEED. Finish on the same wheel you started with.\n\nVale scratched this into the plate —\n“The knocking starts before I turn it.”'],
  routing: ['SERVICE YARD   /   WIRING ORDER',
    'At the rear board, lift a switch to connect it. Press TEST to apply the load.\n\nKeep the mast live and the earth connected. Isolate the monitor.\n\nLast fault — return audio detected on a disconnected input. Operator missing.'],
};

const tapes = [
  '02:10   /   RETURN LINE\n“Relay Seven, are you there?”   —   M. Vale',
  '02:17   /   OUTGOING\n“Relay Seven, are you there?”   —   M. Vale',
  '02:24   /   RETURN LINE\nYour voice. Seven minutes from now.',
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
      display.textContent = radio.mhz + ' MHz\n' + '▮'.repeat(bars) + '·'.repeat(12 - bars);
      text.textContent = bars === 12 ? 'Carrier stable. Press E to lock.' :
        ['Find the lower carrier. Maximize the signal.', 'Find the upper carrier. Maximize the signal.',
          'Set transmission frequency to 87.6 MHz.'][radio.channel];
    }
  }
  function open(id) {
    page = id;
    panel.hidden = false;
    panel.classList.toggle('display', !notes[id]);
    display.textContent = '';
    if (notes[id]) {
      if (id === 'log') state.readLog();
      [title.textContent, text.textContent] = notes[id];
      keys.textContent = 'E   CLOSE';
      cue('paper');
    } else if (id === 'code') {
      title.textContent = 'ARCHIVE   /   TIME LOCK';
      text.textContent = 'Return call   ·   HH MM';
      keys.textContent = 'A D  SELECT    W S  CHANGE    E  ENTER    Q  BACK';
      draw();
    } else {
      title.textContent = 'RELAY 07   /   SCAN   0' + (radio.channel + 1) + ' OF 03';
      keys.textContent = 'A D  TUNE      E  LOCK      Q  BACK';
      draw();
    }
  }
  function key(code, repeat) {
    const dx = Number(['KeyD','ArrowRight'].includes(code)) - Number(['KeyA','ArrowLeft'].includes(code));
    const dy = Number(['KeyW','ArrowUp'].includes(code)) - Number(['KeyS','ArrowDown'].includes(code));
    const enter = code === 'KeyE' && !repeat;
    if (code === 'KeyQ' || (enter && notes[page])) return close();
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
          text.textContent = 'Rejected. When did Vale hear the voice?';
          cue('relay');
        }
      }
    } else if (page === 'radio') {
      if (dx) {
        radio.tune(dx);
        cue('tune', radio.strength);
        draw();
      } else if (enter) {
        const track = radio.channel;
        if (!radio.lock()) {
          text.textContent = 'Signal too weak. Tune until the meter is full.';
          cue('relay');
          return;
        }
        page = 'tape';
        ready = track === 2;
        title.textContent = 'RELAY 07   /   BUFFER   0' + (track + 1);
        text.textContent = tapes[track];
        display.textContent = '';
        keys.textContent = track < 2 ? 'E   NEXT CARRIER' : 'E   SEND FINAL SIGNAL     Q   BACK';
        voice(track === 2 ? 107 : 138, track !== 1);
      }
    } else if (page === 'tape' && enter) {
      if (ready) {
        close();
        transmit();
      } else open('radio');
    }
  }
  return { open, key, get active() { return Boolean(page); } };
}
