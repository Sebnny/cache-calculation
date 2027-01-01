/* Practice: makes random questions, checks the answers and shows the working. */

function makeQ() {
  const kind = S.qt === 'any' ? pick(['bits', 'find', 'hits']) : S.qt;
  let c;
  do {
    c =
      kind === 'hits'
        ? { mem: 256, block: 4, cache: pick([16, 32]), map: pick([1, 1, 2, 0]) }
        : {
            mem: 2 ** (14 + rnd(13)),
            block: 2 ** (2 + rnd(4)),
            cache: 2 ** (9 + rnd(8)),
            map: pick(kind === 'find' ? [1, 1, 2, 4] : [1, 2, 4, 8, 0]),
          };
  } while (problem(c));
  const q = { kind, c, tried: false };
  if (kind === 'find') q.a = rnd(c.mem);
  if (kind === 'hits') {
    const base = 4 * rnd(8),
      pool = [base, base + c.cache, base + 4, base + 2 * c.cache].map((x) => x % 256);
    q.seq = Array.from({ length: 6 }, () => pick(pool) + pick([0, 0, 1, 2]));
    q.pol = 'LRU';
  }
  return q;
}
// Each field: [id, label, answer, hint, number base]
function fieldsOf(q) {
  const L = layout(q.c),
    N = L.name;
  if (q.kind === 'bits')
    return [
      ['word', 'Word bits', L.w, 'Use log₂ of the block size.', 10],
      [
        'line',
        N ? N + ' bits' : 'Line bits',
        L.s,
        N === 'Set'
          ? `Find the lines first, divide by ${q.c.map}, then take log₂.`
          : N
            ? 'Divide cache size by block size, then take log₂.'
            : 'Fully associative mapping has no line field.',
        10,
      ],
      [
        'tag',
        'Tag bits',
        L.tag,
        'Subtract the other fields from the address length, log₂ of memory size.',
        10,
      ],
    ];
  if (q.kind === 'find') {
    const p = split(q.a, q.c);
    return [
      ['tag', 'Tag (hex)', p.tag, `The tag is the leftmost ${L.tag} bits.`, 16],
      ['line', N + ' (hex)', p.set, `The ${N.toLowerCase()} is the ${L.s} bits just before the word.`, 16],
      ['word', 'Word (hex)', p.word, `The word is the last ${L.w} bits.`, 16],
    ];
  }
  const r = simulate(q.seq, q.c, q.pol);
  return [
    [
      'hits',
      'Hits',
      r.hits,
      'Turn each address into a block number first. A hit needs that same block to still be in the cache.',
      10,
    ],
    ['miss', 'Misses', q.seq.length - r.hits, 'Every access is either a hit or a miss.', 10],
  ];
}
function drawQ() {
  const q = S.Q,
    c = q.c,
    f = fieldsOf(q);
  $('q').textContent = {
    bits: 'How many bits does each part of the address need?',
    find: `Where does address ${q.a != null ? hx(q.a, lg(c.mem)) : ''} (hex) go in this cache?`,
    hits: `These addresses (hex) are read in order, starting with an empty cache: ${q.seq ? q.seq.map((x) => hx(x, 8)).join(', ') : ''}. How many hits and misses?`,
  }[q.kind];
  const g = [
    `Memory ${size(c.mem)}`,
    `Cache ${size(c.cache)}`,
    `Block ${size(c.block)}`,
    c.map === 1 ? 'Direct mapping' : c.map ? c.map + '-way set associative' : 'Fully associative',
    ...(q.kind === 'hits' && c.map !== 1 ? ['LRU'] : []),
  ];
  $('given').innerHTML = g.map((x) => `<span>${x}</span>`).join('');
  $('fields').innerHTML = f
    .map(
      (x) =>
        `<div class="ans"><label>${x[1]}<input id="a-${x[0]}" autocomplete="off" spellcheck="false"></label><p id="r-${x[0]}" role="status"></p></div>`,
    )
    .join('');
  $('sol').hidden = true;
  $('toSim').hidden = q.kind !== 'hits';
  $('score').textContent = `${S.right} / ${S.asked}`;
}
function first(ok) {
  if (S.Q.tried) return;
  S.Q.tried = true;
  S.asked++;
  if (ok) S.right++;
  $('score').textContent = `${S.right} / ${S.asked}`;
}
function check() {
  let ok = true,
    blank = false;
  for (const [id, , ans, hint, base] of fieldsOf(S.Q)) {
    const t = $('a-' + id).value.trim(),
      r = $('r-' + id),
      v = base === 16 ? parse(t, 16) : t === '' ? NaN : Number(t.replace(/\s*bits?$/i, ''));
    const good = Math.abs(v - ans) < 0.006;
    if (!t) blank = true;
    if (!good) ok = false;
    r.className = good ? 'ok' : t ? 'err' : 'mute';
    r.textContent = good ? 'Correct' : t ? 'Not yet. ' + hint : 'Fill this in.';
  }
  if (!blank) first(ok);
}
function working() {
  const q = S.Q;
  first(false);
  let h;
  if (q.kind === 'hits') {
    const L = layout(q.c);
    h = simulate(q.seq, q.c, q.pol)
      .log.map(
        (x) =>
          `<span>${hx(x.a, 8)}: block ${x.blk}${L.name ? `, ${L.name.toLowerCase()} ${x.set}` : ''}, <b>${x.hit ? 'hit' : 'miss'}</b>${x.out ? `, replaces block ${x.out.blk}` : ''}</span>`,
      )
      .join('');
  } else
    h =
      steps(q.c, q.a || 0)
        .slice(0, q.kind === 'find' ? 6 : 5)
        .map((s) => `<div><b>${s[0]}:</b> ${s[1]}<br>${s[2]} → <b>${s[3]}</b></div>`)
        .join('') +
      (q.kind === 'find'
        ? `<div style="overflow-wrap:anywhere"><b>In binary:</b> ${q.a.toString(2).padStart(lg(q.c.mem), '0')}</div>`
        : '');
  $('sol').innerHTML = '<h3>Working</h3>' + h;
  $('sol').hidden = false;
}
