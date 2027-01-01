/* Simulate: sends addresses into the cache one at a time and shows each hit or miss. */

function seqOf() {
  const v = list(S.seq);
  let e = '';
  if (!v.length) e = 'Type at least one address.';
  else if (v.length > 200) e = 'Use 200 addresses or fewer.';
  else if (v.some(Number.isNaN))
    e = `"${S.seq.split(/[\s,]+/).filter(Boolean)[v.findIndex(Number.isNaN)]}" is not a valid address in this number system.`;
  else if (v.some((x) => x >= S.cfg.mem))
    e = `${show(v.find((x) => x >= S.cfg.mem))} is outside ${size(S.cfg.mem)} of memory.`;
  return { v: e ? [] : v, e };
}
const bar = (n, r, len, cur) =>
  `<div class="bar ${cur ? 'cur' : ''}"><span>${n}</span><span><i style="width:${len ? (r / len) * 100 : 0}%"></i></span><span>${r}/${len} hits</span></div>`;
function drawSim() {
  const { v, e } = seqOf(),
    c = S.cfg,
    L = layout(c);
  msg('seqErr', e);
  S.at = Math.min(S.at, v.length);
  const all = simulate(v, c, S.pol),
    R = simulate(v.slice(0, S.at), c, S.pol),
    cur = R.log[S.at - 1],
    N = L.name.toLowerCase();
  $('next').disabled = S.at >= v.length;
  $('back').disabled = $('reset').disabled = !S.at;
  $('play').disabled = !v.length;
  $('play').textContent = timer ? 'Pause' : 'Play';
  $('trace').innerHTML = v
    .map(
      (a, i) =>
        `<button data-i="${i + 1}" class="${i < S.at ? (all.log[i].hit ? 'h' : 'x') : ''} ${i + 1 === S.at ? 'cur' : ''}">${show(a)}<small>${i < S.at ? (all.log[i].hit ? 'Hit' : 'Miss') : 'Waiting'}</small></button>`,
    )
    .join('');
  if (!cur)
    $('now').innerHTML =
      `<div class="verdict">Empty cache</div><p>Press Next address to send the first one in.</p>`;
  else {
    const had = (simulate(v.slice(0, S.at - 1), c, S.pol).cache.get(cur.set) || []).map((x) =>
        hx(x.tag, L.tag),
      ),
      T = hx(cur.tag, L.tag),
      where = c.map === 1 ? 'line' : N ? 'set' : 'cache';
    const look = !had.length
      ? `The ${where} is empty, so this is a miss.`
      : cur.hit
        ? `The ${where} already holds tag ${T}. Same tag, so this is a hit.`
        : `The ${where} holds tag ${had.length > 8 ? had.slice(0, 8).join(', ') + ' and more' : had.join(', ')}, not ${T}, so this is a miss.`;
    const then = cur.hit
      ? 'The word comes straight from the cache.'
      : cur.out
        ? `The block is copied from main memory and replaces tag ${hx(cur.out.tag, L.tag)}${c.map === 1 ? '' : ' (' + S.pol + ')'}.`
        : 'The block is copied from main memory into the free line.';
    $('now').innerHTML =
      `<div class="verdict ${cur.hit ? 'h' : ''}">${cur.hit ? 'Hit' : 'Miss'}</div><div class="chips"><span class="c-tag">Tag ${T}</span>${L.s ? `<span class="c-line">${L.name} ${hx(cur.set, L.s)}</span>` : ''}${L.w ? `<span class="c-word">Word ${hx(cur.word, L.w)}</span>` : ''}</div>
    <ol class="how"><li>${N ? `Go to ${N} ${hx(cur.set, L.s)}.` : 'Any line is allowed, so check them all.'}</li><li>${look}</li><li>${then}</li></ol><p><b>${R.hits} hit${R.hits === 1 ? '' : 's'} out of ${S.at} so far</b></p>`;
  }
  const small = L.sets <= 16,
    ids = small
      ? [...Array(L.sets).keys()]
      : [...new Set(v.map((a) => split(a, c).set))].sort((x, y) => x - y).slice(0, 24);
  $('grid').innerHTML = ids
    .map((s) => {
      const set = R.cache.get(s) || [],
        n = L.ways <= 8 ? L.ways : Math.min(L.ways, set.length + 1),
        on = cur && cur.set === s;
      return `<div class="set ${on ? 'cur' : ''}"><b>${N ? `${L.name} ${hx(s, L.s)}` : 'All lines'}</b><div class="ways">${Array.from(
        { length: n },
        (_, w) => {
          const x = set[w],
            me = on && cur.way === w;
          return x
            ? `<div class="way full ${me ? (cur.hit ? 'h' : 'new') : ''}"><strong>Tag ${hx(x.tag, L.tag)}</strong>Block ${commas(x.blk)}</div>`
            : `<div class="way mute">Empty</div>`;
        },
      ).join('')}</div></div>`;
    })
    .join('');
  $('gridNote').textContent = !small
    ? `Showing the ${ids.length} ${N}${ids.length > 1 ? 's' : ''} these addresses use, out of ${commas(L.sets)}. Numbers are in hex.`
    : L.ways > 8
      ? `${commas(L.ways)} lines in total. Empty ones are shortened to one box.`
      : 'Tags and ' + (N || 'line') + ' numbers are in hex.';
  $('cmpMap').innerHTML = [
    [1, 'Direct'],
    [2, '2-way'],
    [4, '4-way'],
    [8, '8-way'],
    [0, 'Fully associative'],
  ]
    .filter((m) => (m[0] < 4 || m[0] === c.map) && !problem({ ...c, map: m[0] }))
    .map((m) => bar(m[1], simulate(v, { ...c, map: m[0] }, S.pol).hits, v.length, m[0] === c.map))
    .join('');
  $('cmpPol').innerHTML = ['LRU', 'FIFO', 'LFU']
    .map((p) => bar(p, simulate(v, c, p).hits, v.length, p === S.pol))
    .join('');
  $('polNote').textContent =
    c.map === 1
      ? 'With direct mapping each block has only one possible line, so the replacement rule changes nothing.'
      : '';
}
function stop() {
  clearInterval(timer);
  timer = 0;
}
