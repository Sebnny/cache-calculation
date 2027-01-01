/* Split an address: the coloured strip, the six steps, the block and line counts, and the mapping comparison. */

function steps(c, a) {
  const L = layout(c),
    p = split(a, c),
    N = L.name.toLowerCase();
  const mid =
    c.map === 1
      ? [
          'Line bits',
          'Line bits = log<sub>2</sub>(number of lines)',
          `log<sub>2</sub>(${commas(L.lines)})`,
          `${L.s} bits`,
        ]
      : c.map
        ? [
            'Set bits',
            `Sets = lines ÷ ${c.map} ways, then take log<sub>2</sub>`,
            `${commas(L.lines)} ÷ ${c.map} = ${commas(L.sets)} sets = ${pow(L.sets)}`,
            `${L.s} bits`,
          ]
        : [
            'No line field',
            'A block may go in any line, so nothing in the address picks one',
            'Every tag is compared at once',
            '0 bits',
          ];
  return [
    [
      'Address length',
      'Address bits = log<sub>2</sub>(memory size)',
      `${size(c.mem)} = ${pow(c.mem)} bytes`,
      `${L.n} bits`,
    ],
    [
      'Word bits',
      'Word bits = log<sub>2</sub>(block size)',
      `${size(c.block)} = ${pow(c.block)} bytes`,
      `${L.w} bits`,
    ],
    [
      'Lines in the cache',
      'Lines = cache size ÷ block size',
      `${size(c.cache)} ÷ ${size(c.block)}`,
      `${commas(L.lines)} lines = ${pow(L.lines)}`,
    ],
    mid,
    [
      'Tag bits',
      `Tag = address bits − ${N ? N + ' bits − ' : ''}word bits`,
      `${L.n} − ${N ? L.s + ' − ' : ''}${L.w}`,
      `${L.tag} bits`,
    ],
    [
      'Read the address',
      `Block = address ÷ block size${N ? `, ${N} = block mod ${commas(L.sets)}` : ''}`,
      `Block ${commas(p.blk)}${N ? `, ${N} ${commas(p.set)}` : ''} (decimal)`,
      `Tag ${hx(p.tag, L.tag)}${N ? `, ${N} ${hx(p.set, L.s)}` : ''}, word ${hx(p.word, L.w)} (hex)`,
    ],
  ];
}
function drawSplit() {
  const c = S.cfg,
    L = layout(c);
  let a = parse(S.addr, S.fmt),
    e = '';
  if (Number.isNaN(a))
    e = 'Type a valid ' + { 16: 'hexadecimal', 10: 'decimal', 2: 'binary' }[S.fmt] + ' address.';
  else if (a >= c.mem)
    e = `That address is outside ${size(c.mem)} of memory. The highest is ${show(c.mem - 1)}.`;
  msg('addrErr', e);
  if (e) a = 0;
  const bin = a.toString(2).padStart(L.n, '0'),
    p = split(a, c),
    st = S.step;
  const F = [
    ['tag', 'Tag', L.tag, p.tag, 5],
    ['line', L.name, L.s, p.set, 4],
    ['word', 'Word', L.w, p.word, 2],
  ].filter((f) => f[2] > 0);
  let i = 0;
  $('strip').innerHTML = F.map(([k, n, b, v, at]) => {
    const t = bin.slice(i, (i += b)),
      on = st >= at;
    return `<div class="f ${k} ${on ? 'on' : ''}" style="flex:${b} 1 ${b < 3 ? 76 : 0}px"><div class="bits">${[...t].map((x) => `<b>${x}</b>`).join('')}</div><div class="cap">${on ? `${n}, ${b} bit${b > 1 ? 's' : ''}${st >= 6 ? `<span>${hx(v, b)}</span>` : ''}` : '?'}</div></div>`;
  }).join('');
  $('steps').innerHTML = steps(c, a)
    .map(
      (s, j) =>
        `<li class="${j + 1 === st ? 'now' : j + 1 > st ? 'off' : ''}"><h3>${j + 1}. ${s[0]}</h3><div class="mute">${s[1]}</div><div class="m"><span>${s[2]}</span><strong>${s[3]}</strong></div></li>`,
    )
    .join('');
  $('sPos').textContent = `Step ${st} of 6`;
  $('sFirst').disabled = $('sBack').disabled = st <= 1;
  $('sNext').disabled = st >= 6;
  $('after').hidden = st < 6;
  $('wait').hidden = st >= 6;
  for (const [t, id] of [
    ['move', 'move'],
    ['count', 'count'],
    ['three', 'three'],
  ]) {
    $(id).hidden = t !== S.sub;
    $('t-' + t).setAttribute('aria-selected', t === S.sub);
    $('t-' + t).tabIndex = t === S.sub ? 0 : -1;
  }
  drawMap();
  const M = c.mem / c.block,
    share = M / L.sets,
    N = L.name.toLowerCase(),
    P = (x) => (x > 1 ? ' = ' + pow(x) : ''),
    one = (x, w) => commas(x) + ' ' + w + (x === 1 ? '' : 's');
  $('cntT').textContent =
    { 1: 'Direct mapping', 0: 'Fully associative mapping' }[c.map] || `${c.map}-way set associative mapping`;
  $('cntT').textContent += ' in numbers';
  $('facts').innerHTML = [
    [M, 'blocks in main memory', `${size(c.mem)} ÷ ${size(c.block)}${P(M)}`],
    [
      L.lines,
      L.lines === 1 ? 'line in the cache' : 'lines in the cache',
      `${size(c.cache)} ÷ ${size(c.block)}${P(L.lines)}`,
    ],
    ...(c.map === 1
      ? []
      : [
          [
            L.sets,
            L.sets === 1 ? 'set' : 'sets',
            c.map
              ? `${commas(L.lines)} lines ÷ ${c.map} ways${P(L.sets)}`
              : 'The whole cache acts as one set',
          ],
        ]),
    [
      L.ways,
      L.ways === 1 ? 'line a block can use' : 'lines a block can use',
      c.map === 1
        ? 'Each block has one fixed line'
        : c.map
          ? `Any line in its set (${c.map}-way)`
          : 'Any line in the cache',
    ],
    [
      share,
      c.map ? `blocks share each ${N}` : 'blocks share the whole cache',
      c.map ? `${commas(M)} blocks ÷ ${one(L.sets, N)}${P(share)}` : 'Every block may go in any line',
    ],
  ]
    .map((x) => `<div><strong>${commas(x[0])}</strong><b>${x[1]}</b><span class="mute">${x[2]}</span></div>`)
    .join('');
  const from = p.blk * c.block;
  $('cntP').textContent =
    `This address is in block ${commas(p.blk)}, which covers ${c.block > 1 ? `addresses ${show(from)} to ${show(from + c.block - 1)}` : `only address ${show(from)}`}. ` +
    (c.map === 1
      ? `That block can only go in line ${commas(p.set)}.`
      : c.map
        ? `That block can go in any of the ${c.map} lines in set ${commas(p.set)}.`
        : `That block can go in any of the ${one(L.lines, 'line')}.`) +
    (S.fmt === 10 ? '' : ' Block' + (N ? ' and ' + N : '') + ' numbers here are in decimal.');
  $('maps').innerHTML = [
    [1, 'Direct'],
    [c.map > 1 ? c.map : 2, (c.map > 1 ? c.map : 2) + '-way set associative'],
    [0, 'Fully associative'],
  ]
    .filter((m) => !problem({ ...c, map: m[0] }))
    .map(([m, n]) => {
      const k = { ...c, map: m },
        l = layout(k),
        q = split(a, k);
      return `<div class="mp"><b class="${m === c.map ? 'cur' : ''}">${n}</b><div>${[
        ['tag', 'Tag', l.tag, q.tag],
        ['line', l.name, l.s, q.set],
        ['word', 'Word', l.w, q.word],
      ]
        .filter((f) => f[2] > 0)
        .map(
          (f) =>
            `<span class="c-${f[0]}" style="flex:${f[2]} 1 0">${f[1]}, ${f[2]} bit${f[2] > 1 ? 's' : ''}<strong>${hx(f[3], f[2])}</strong></span>`,
        )
        .join('')}</div></div>`;
    })
    .join('');
}
