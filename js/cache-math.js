/* Cache maths: address fields, splitting an address, and the cache simulation.
   Nothing here touches the page, so it can be read and tested on its own. */

const lg = Math.log2;
const size = (b) =>
  b >= 2 ** 30
    ? b / 2 ** 30 + ' GB'
    : b >= 2 ** 20
      ? b / 2 ** 20 + ' MB'
      : b >= 1024
        ? b / 1024 + ' KB'
        : b + (b === 1 ? ' byte' : ' bytes');
// cfg = {mem, cache, block, map}; map: 1 = direct, 2/4/8 = k-way, 0 = fully associative
function layout(c) {
  const lines = c.cache / c.block,
    ways = c.map || lines,
    sets = lines / ways;
  const n = lg(c.mem),
    w = lg(c.block),
    s = lg(sets);
  return { n, w, s, tag: n - s - w, lines, ways, sets, name: c.map === 1 ? 'Line' : c.map ? 'Set' : '' };
}
function problem(c) {
  if (c.block > c.cache)
    return 'The block is bigger than the cache. Choose a smaller block or a bigger cache.';
  if (c.cache >= c.mem) return 'The cache must be smaller than main memory.';
  if (c.map > c.cache / c.block)
    return `This cache has only ${c.cache / c.block} line${c.cache / c.block > 1 ? 's' : ''}, too few for ${c.map}-way mapping.`;
  return '';
}
function split(a, c) {
  const L = layout(c),
    blk = Math.floor(a / c.block);
  return { word: a % c.block, blk, set: blk % L.sets, tag: Math.floor(blk / L.sets) };
}
// Runs a list of addresses and returns one record per access plus the final cache contents
function simulate(addrs, c, pol) {
  const L = layout(c),
    cache = new Map(),
    log = [];
  let hits = 0;
  addrs.forEach((a, t) => {
    const p = split(a, c);
    if (!cache.has(p.set)) cache.set(p.set, []);
    const set = cache.get(p.set);
    let way = set.findIndex((x) => x.tag === p.tag),
      out = null;
    const hit = way >= 0;
    if (hit) {
      hits++;
      set[way].used = t;
      set[way].count++;
    } else {
      const fresh = { tag: p.tag, blk: p.blk, loaded: t, used: t, count: 1 };
      if (set.length < L.ways) way = set.push(fresh) - 1;
      else {
        const key = { LRU: 'used', FIFO: 'loaded', LFU: 'count' }[pol];
        way = 0;
        set.forEach((x, i) => {
          const y = set[way];
          if (x[key] < y[key] || (x[key] === y[key] && x.loaded < y.loaded)) way = i;
        });
        out = set[way];
        set[way] = fresh;
      }
    }
    log.push({ a, ...p, hit, way, out });
  });
  return { log, cache, hits };
}
