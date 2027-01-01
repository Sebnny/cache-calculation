/* Split an address: the main memory to cache diagram ("Where it goes"). */

// Main memory table on the left, cache table on the right, shortened to the rows that matter
function drawMap() {
  const c = S.cfg,
    W = $('map2').clientWidth;
  if (!W || problem(c)) return;
  let a = parse(S.addr, S.fmt);
  if (!(a < c.mem)) a = 0;
  const L = layout(c),
    p = split(a, c),
    M = c.mem / c.block,
    N = L.name,
    other = p.blk + L.sets < M ? p.blk + L.sets : p.blk - L.sets;
  const spread = (list, last) => {
    const out = [];
    let prev = -1;
    for (const x of [...new Set(list)].filter((x) => x >= 0 && x <= last).sort((x, y) => x - y)) {
      if (x > prev + 1) out.push(null);
      out.push(x);
      prev = x;
    }
    if (prev < last) out.push(null);
    return out;
  };
  const mem = spread([p.blk - 1, p.blk, p.blk + 1, ...(N ? [other] : [])], M - 1);
  // cache rows: {n: label, me: holds this block, ok: this block may use it}
  let rows;
  if (c.map === 1)
    rows = spread([p.set - 1, p.set, p.set + 1], L.sets - 1).map((x) =>
      x === null ? null : { n: hx(x, L.s), me: x === p.set, ok: x === p.set },
    );
  else if (c.map)
    rows = spread([p.set - 1, p.set, p.set + 1], L.sets - 1).flatMap((x) =>
      x === null
        ? [null]
        : x !== p.set
          ? [{ n: hx(x, L.s), t: `${c.map} lines` }]
          : Array.from({ length: c.map }, (_, w) => ({ n: hx(x, L.s), me: !w, ok: true })),
    );
  else
    rows = spread([0, 1, 2, 3, L.lines - 1], L.lines - 1).map((x) =>
      x === null ? { gap: true, ok: true } : { n: hx(x, lg(L.lines)), me: x === 0, ok: true },
    );
  const H = 36,
    top = 66,
    gap = (r) => r === null || r.gap,
    place = (list) => {
      let y = top;
      return list.map((r) => {
        const o = y;
        y += gap(r) ? 26 : H;
        return o;
      });
    };
  const my = place(mem),
    cy = place(rows),
    end = (l, y) => y[y.length - 1] + (gap(l[l.length - 1]) ? 26 : H),
    full = Math.max(end(mem, my), end(rows, cy)) + 8;
  const mw = W * 0.43,
    cx = W * 0.6,
    cw = W * 0.4 - 2,
    m1 = mw * 0.4,
    m2 = mw * 0.7,
    c1 = cw * 0.26,
    c2 = cw * 0.56;
  const cell = (x, y, w, t, fill, k) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${H}" fill="${fill || 'none'}" stroke="var(--rule)"/><text x="${x + w / 2}" y="${y + 24}" text-anchor="middle" class="${k || ''}">${t}</text>`;
  const dots = (x, w, y) => `<text x="${x + w / 2}" y="${y + 18}" text-anchor="middle">⋮</text>`,
    head = (x, w, t) => `<text x="${x + w / 2}" y="56" text-anchor="middle" class="sm">${t}</text>`;
  let g =
    `<text x="1" y="20" class="hd">Main memory</text><text x="${cx}" y="20" class="hd">Cache</text>` +
    head(1, m1, 'Address') +
    head(1 + m1, N ? m2 - m1 : mw - m1, 'Tag') +
    (N ? head(1 + m2, mw - m2, N) : '') +
    head(cx, c1, N || 'Line') +
    head(cx + c1, c2 - c1, 'Tag') +
    head(cx + c2, cw - c2, 'Data');
  let from = 0,
    rival = null;
  mem.forEach((b, i) => {
    const y = my[i];
    if (b === null) {
      g += dots(1, mw, y);
      return;
    }
    const q = split(b * c.block, c),
      me = b === p.blk,
      riv = N && !me && q.set === p.set;
    if (me) from = y + H / 2;
    if (riv) rival = y + H / 2;
    g +=
      cell(1, y, m1, hx(b * c.block, L.n), me ? 'var(--soft)' : '', me ? 'k' : '') +
      cell(1 + m1, y, N ? m2 - m1 : mw - m1, hx(q.tag, L.tag), me ? 'var(--tag)' : '', me ? 'w' : '') +
      (N
        ? cell(1 + m2, y, mw - m2, hx(q.set, L.s), me || riv ? 'var(--line)' : '', me || riv ? 'w' : '')
        : '');
  });
  let to = 0,
    lo = Infinity,
    hi = 0;
  rows.forEach((r, i) => {
    const y = cy[i];
    if (r && r.ok) {
      lo = Math.min(lo, y);
      hi = Math.max(hi, y + (r.gap ? 26 : H));
    }
    if (gap(r)) {
      g += dots(cx, cw, y);
      return;
    }
    if (r.me) to = y + H / 2;
    g +=
      cell(cx, y, c1, r.n, r.ok && N ? 'var(--line)' : '', r.ok && N ? 'w' : '') +
      (r.t
        ? cell(cx + c1, y, cw - c1, r.t, '', 'sm')
        : cell(cx + c1, y, c2 - c1, r.me ? hx(p.tag, L.tag) : '', r.me ? 'var(--tag)' : '', r.me ? 'w' : '') +
          cell(cx + c2, y, cw - c2, r.me ? 'This block' : '', r.me ? 'var(--soft)' : '', r.me ? 'k' : ''));
  });
  const x1 = mw + 2,
    x2 = cx - 4,
    mid = (x1 + x2) / 2,
    path = (y1, y2) => `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2 - 9} ${y2}`,
    tip = (y, f) => `<path d="M${x2 - 10} ${y - 7}L${x2} ${y}L${x2 - 10} ${y + 7}Z" fill="${f}"/>`;
  g += `<rect x="${cx}" y="${lo}" width="${cw}" height="${hi - lo}" fill="none" stroke="var(--ink)" stroke-width="3"/>`;
  if (rival !== null) {
    const y = c.map === 1 ? to + 10 : hi - H / 2;
    g += `<path d="${path(rival, y)}" fill="none" stroke="var(--line)" stroke-width="2.5" stroke-dasharray="6 5"/>${tip(y, 'var(--line)')}`;
  }
  g += `<path d="${path(from, c.map === 1 ? to - 5 : to)}" fill="none" stroke="var(--tag)" stroke-width="4"/>${tip(c.map === 1 ? to - 5 : to, 'var(--tag)')}`;
  $('map2').setAttribute('height', full);
  $('map2').innerHTML = g;
  $('mapP').textContent =
    (c.map === 1
      ? 'The solid line is your block going to its only possible line, marked by the thick box. The dashed line is another block with the same line number. It would replace yours.'
      : c.map
        ? `The solid line is your block going into its set. It may use any of the ${c.map} lines in the thick box. The dashed line is another block with the same set number. It can sit beside yours.`
        : 'The thick box covers the whole cache, because your block may use any line. Here it takes the first one.') +
    ' Numbers are in hex, and the cache starts empty.';
}
