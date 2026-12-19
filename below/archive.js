// Deliberately low-resolution reconstruction of the reverse side of the mast.
import { seeded } from './render.js';
export function archive(canvas, time) {
  const g = canvas.getContext('2d'),
    rand = seeded(7);
  g.fillStyle = '#05080c';
  g.fillRect(0, 0, 320, 180);
  if (time > 5.7) return;
  g.save();
  g.translate(Math.round(Math.sin(time) * 3), Math.round(time * 1.6));
  g.fillStyle = '#455360';
  g.fillRect(-5, -16, 330, 196);
  for (let j = 0; j < 3; j++) {
    g.fillStyle = ['#303d47', '#1d292e', '#101417'][j];
    for (let i = 0; i < 64; i++) {
      const x = rand() * 330 - 5,
        y = rand() * 62 + 29 + j * 24;
      g.beginPath();
      g.moveTo(x, y);
      for (const s of [1, -1]) {
        for (let a = 1; a < 7; a++) {
          const k = s === 1 ? a : 7 - a;
          g.lineTo(x + s * k * 2, y + k * 10);
          g.lineTo(x + s * k, y + k * 10);
        }
        g.lineTo(x + s * 5, 188);
      }
      g.fill();
    }
  }
  g.strokeStyle = '#11171d';
  g.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 9 + i * 14,
      w = 3 + i * 1.7;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(202 + s * w, y);
      g.lineTo(202 + s * (w + 2), y + 14);
      g.lineTo(202 - s * w, y);
      g.stroke();
    }
  }
  g.fillStyle = '#090c11';
  g.fillRect(109, 116, 106, 64);
  g.fillStyle = '#d59454';
  g.fillRect(123, 128, 11, 6);
  if (time % 1.8 < 0.8) {
    g.fillStyle = '#ff4318';
    g.fillRect(200, 5, 4, 4);
  }
  g.restore();
  g.fillStyle = '#ceded8';
  g.font = '10px monospace';
  g.fillText('CH 07   ◉   05:24:0' + Math.floor(time), 12, 16);
  g.fillStyle = '#090e144f';
  for (let i = 0; i < 180; i += 2) g.fillRect(0, i, 320, 1);
  g.fillStyle = '#c8fbff61';
  for (let i = 0; i < 440; i++) g.fillRect(rand() * 320, rand() * 180, 2, 1);
  g.fillRect(0, (time * 65) % 180, 320, 2);
}
