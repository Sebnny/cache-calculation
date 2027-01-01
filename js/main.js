/* Connects the buttons and menus to the functions above, then starts the site. Must load last. */

function sync() {
  for (const k of ['mem', 'cache', 'block', 'map']) $(k).value = S.cfg[k];
  $('pol').value = S.pol;
  $('fmt').value = S.fmt;
  $('addr').value = S.addr;
  $('seq').value = S.seq;
  $('qt').value = S.qt;
}
function draw() {
  const p = problem(S.cfg);
  msg('cfgErr', p);
  for (const id of ['v-split', 'v-simulate']) $(id).style.opacity = p ? 0.25 : 1;
  $('v-split').inert = $('v-simulate').inert = !!p;
  if (p) {
    stop();
    return;
  }
  drawSplit();
  drawSim();
}
function route() {
  const v = ['split', 'simulate', 'practice'].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : 'split';
  for (const k of ['split', 'simulate', 'practice']) $('v-' + k).hidden = k !== v;
  $('cfg').hidden = v === 'practice';
  if (v !== 'simulate' && timer) {
    stop();
    draw();
  }
  document
    .querySelectorAll('nav a')
    .forEach((a) =>
      a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'),
    );
}
const opts = (id, a, b) =>
  ($(id).innerHTML = Array.from(
    { length: b - a + 1 },
    (_, i) => `<option value="${2 ** (a + i)}">${size(2 ** (a + i))}</option>`,
  ).join(''));
opts('mem', 6, 32);
opts('cache', 4, 23);
opts('block', 0, 10);
$('presets').innerHTML = PRE.map((p, i) => (p.more ? '' : `<button data-p="${i}">${p.n}</button>`)).join('');
for (const k of ['mem', 'cache', 'block', 'map'])
  $(k).onchange = (e) => {
    S.cfg[k] = +e.target.value;
    stop();
    draw();
  };
$('pol').onchange = (e) => {
  S.pol = e.target.value;
  draw();
};
$('fmt').onchange = (e) => {
  const old = S.fmt,
    f = +e.target.value,
    a = parse(S.addr, old),
    v = list(S.seq, old);
  S.fmt = f;
  if (!Number.isNaN(a)) S.addr = show(a);
  if (!v.some(Number.isNaN)) S.seq = v.map((x) => show(x)).join(' ');
  sync();
  draw();
};
$('addr').oninput = (e) => {
  S.addr = e.target.value;
  drawSplit();
};
$('rand').onclick = () => {
  S.addr = show(rnd(S.cfg.mem));
  sync();
  drawSplit();
};
$('sub').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    S.sub = b.dataset.t;
    drawSplit();
  }
};
$('sub').onkeydown = (e) => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!d) return;
  const T = ['move', 'count', 'three'];
  S.sub = T[(T.indexOf(S.sub) + d + 3) % 3];
  drawSplit();
  $('t-' + S.sub).focus();
};
$('sFirst').onclick = () => {
  S.step = 1;
  drawSplit();
};
$('sBack').onclick = () => {
  S.step--;
  drawSplit();
};
$('sNext').onclick = () => {
  S.step++;
  drawSplit();
};
$('seq').oninput = (e) => {
  S.seq = e.target.value;
  S.at = 0;
  stop();
  drawSim();
};
$('next').onclick = () => {
  stop();
  S.at++;
  drawSim();
};
$('back').onclick = () => {
  stop();
  S.at--;
  drawSim();
};
$('reset').onclick = () => {
  stop();
  S.at = 0;
  drawSim();
};
$('play').onclick = () => {
  if (timer) stop();
  else {
    const n = seqOf().v.length;
    if (S.at >= n) S.at = 0;
    timer = setInterval(() => {
      S.at++;
      if (S.at >= n) stop();
      drawSim();
    }, 1400);
  }
  drawSim();
};
$('trace').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    stop();
    S.at = +b.dataset.i;
    drawSim();
  }
};
function load(c, pol, seq, at) {
  stop();
  S.cfg = { ...c };
  S.pol = pol;
  S.fmt = 16;
  S.seq = seq;
  S.at = at;
  S.addr = show(parse(seq.split(' ')[0], 16));
  sync();
  draw();
}
$('polEx').onclick = () => {
  const p = PRE.find((x) => x.more);
  load(p.c, p.p, p.s, 7);
};
$('presets').onclick = (e) => {
  const p = PRE[e.target.dataset.p];
  if (p) load(p.c, p.p, p.s, 0);
};
$('quiz').onsubmit = (e) => {
  e.preventDefault();
  check();
};
$('show').onclick = working;
$('newq').onclick = () => {
  S.Q = makeQ();
  drawQ();
};
$('qt').onchange = (e) => {
  S.qt = e.target.value;
  S.Q = makeQ();
  drawQ();
};
$('toSim').onclick = () => {
  load(S.Q.c, S.Q.pol, S.Q.seq.map((x) => hx(x, 8)).join(' '), 0);
  location.hash = 'simulate';
};
addEventListener('hashchange', route);
const mapRo = new ResizeObserver(drawMap);
mapRo.observe($('map2'));
const hot = window.claude?.hot;
function start(d) {
  if (d && d.cfg) S = { ...S, ...d };
  if (!['move', 'count', 'three'].includes(S.sub)) S.sub = 'move';
  if (!['any', 'bits', 'find', 'hits'].includes(S.qt)) S.qt = 'any';
  if (S.Q && !['bits', 'find', 'hits'].includes(S.Q.kind)) S.Q = null;
  if (!S.Q) S.Q = makeQ();
  sync();
  draw();
  drawQ();
  route();
}
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(start);
else start(hot?.data);
