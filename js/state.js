/* Shared helpers, the example address lists, and S, the object that holds every current setting. */

const $ = (id) => document.getElementById(id);
const hx = (v, b) =>
  v
    .toString(16)
    .toUpperCase()
    .padStart(Math.max(1, Math.ceil(b / 4)), '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (m) => '&#' + m.charCodeAt(0) + ';');
const rd = (x) => +x.toFixed(4),
  pow = (b) => `2<sup>${lg(b)}</sup>`,
  commas = (x) => x.toLocaleString('en-US');
const pick = (a) => a[Math.floor(Math.random() * a.length)],
  rnd = (n) => Math.floor(Math.random() * n);
const PRE = [
  {
    n: 'Thrashing',
    c: { mem: 2 ** 24, cache: 2 ** 16, block: 4, map: 1 },
    p: 'LRU',
    s: '000000 010000 000000 010000',
  },
  {
    n: 'Neighbouring data',
    c: { mem: 1024, cache: 64, block: 16, map: 1 },
    p: 'LRU',
    s: '000 004 008 00C 010 014 018 01C',
  },
  {
    n: 'LRU against FIFO',
    more: 1,
    c: { mem: 256, cache: 16, block: 4, map: 0 },
    p: 'LRU',
    s: '00 04 08 0C 00 10 00',
  },
  {
    n: 'Loop in a small cache',
    c: { mem: 1024, cache: 32, block: 4, map: 2 },
    p: 'LRU',
    s: '000 004 040 000 004 040 000 004 040',
  },
];
let S = {
  cfg: { ...PRE[0].c },
  pol: 'LRU',
  fmt: 16,
  addr: '16339C',
  step: 1,
  sub: 'move',
  seq: PRE[0].s,
  at: 2,
  qt: 'any',
  right: 0,
  asked: 0,
  Q: null,
};
let timer = 0;
const parse = (t, f) => {
  t = t.trim().replace(f === 16 ? /^0x|h$/gi : f === 2 ? /^0b/i : /^$/, '');
  return (f === 16 ? /^[0-9a-f]+$/i : f === 2 ? /^[01]+$/ : /^\d+$/).test(t) ? parseInt(t, f) : NaN;
};
const show = (a, f = S.fmt) =>
  f === 16 ? hx(a, lg(S.cfg.mem)) : f === 2 ? a.toString(2).padStart(lg(S.cfg.mem), '0') : String(a);
const list = (t, f = S.fmt) =>
  t
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((x) => parse(x, f));
const msg = (id, t) => {
  $(id).textContent = t;
  $(id).hidden = !t;
};
