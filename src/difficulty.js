// All times use simulation seconds. Normal keeps the original per-scene waits.
export const normal = Object.freeze({
  id: 'normal', hints: true, rearLimit: null, dwell: 0.11,
  windup: wait => wait,
  speed: rush => Math.min(10, 3.2 + rush * 8),
});
export const hardcore = Object.freeze({
  id: 'hardcore', hints: false, rearLimit: 3, dwell: 0.15,
  // A shorter corridor needs a longer tell. The rush still has to make contact.
  windup: (_, range) => 0.62 + (14 - range) * 0.034,
  speed: rush => Math.min(23, 10 + rush * 32),
});
