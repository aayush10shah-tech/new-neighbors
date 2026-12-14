// Seating planner. A room is `tables` tables of `size` seats; tablemates are "neighbors".
// A plan is one seat array per week: seat s holds a student index, or -1 for an empty seat.
// Seat s sits at table floor(s / size). Tables 0 .. frontTables-1 are the front row.

export interface Options {
  n: number; // students
  size: number; // seats per table
  tables: number; // tables in the room (raised if too few for n)
  frontTables: number; // tables in the front row
  weeks: number;
  apart: [number, number][]; // pairs who must never share a table
  front: number[]; // students who need a front-row table
  seed: number;
  effort?: number; // search steps per seat (default 120)
}

export type Week = number[];

/** Small seeded PRNG (mulberry32) so the same inputs always give the same plan. */
export function rng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const tableCount = (o: Pick<Options, 'n' | 'size' | 'tables'>) => Math.max(o.tables, Math.ceil(o.n / o.size), 1);

const grid = (n: number) => Array.from({ length: n }, () => new Array<number>(n).fill(0));

// Cost weights. A rule break outweighs any number of repeats; a repeat costs more each time.
export const W = { apart: 10000, front: 5000, uneven: 400, repeat: 10 };

/** Pair counts: how many weeks each pair has shared a table. */
export function history(weeks: Week[], n: number, size: number): number[][] {
  const h = grid(n);
  for (const seats of weeks) {
    for (const t of tablesOf(seats, size)) {
      for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { h[t[i]][t[j]]++; h[t[j]][t[i]]++; }
    }
  }
  return h;
}

/** The students at each table, empty seats dropped. */
export function tablesOf(seats: Week, size: number): number[][] {
  const out: number[][] = [];
  for (let s = 0; s < seats.length; s++) {
    if (s % size === 0) out.push([]);
    if (seats[s] >= 0) out[out.length - 1].push(seats[s]);
  }
  return out;
}

/** Plan every week. Each week is searched (simulated annealing over seat swaps) against the weeks before it. */
export function plan(o: Options): Week[] {
  const { n, size, weeks } = o;
  if (n === 0) return Array.from({ length: weeks }, () => []);
  const T = tableCount(o);
  const S = T * size;
  const rand = rng(o.seed);
  const h = grid(n);
  const apart = grid(n);
  for (const [a, b] of o.apart) if (a !== b) { apart[a][b] = 1; apart[b][a] = 1; }
  const needsFront = new Array<boolean>(n).fill(false);
  for (const f of o.front) needsFront[f] = true;
  const lo = Math.floor(n / T), hi = Math.ceil(n / T);
  const steps = (o.effort ?? 120) * S;

  const tableCost = (seats: Week, t: number) => {
    let c = 0, occ = 0;
    const base = t * size;
    for (let i = base; i < base + size; i++) {
      const a = seats[i];
      if (a < 0) continue;
      occ++;
      if (needsFront[a] && t >= o.frontTables) c += W.front;
      for (let j = i + 1; j < base + size; j++) {
        const b = seats[j];
        if (b < 0) continue;
        if (apart[a][b]) c += W.apart;
        c += W.repeat * h[a][b] * h[a][b];
      }
    }
    if (occ < lo) c += W.uneven * (lo - occ);
    if (occ > hi) c += W.uneven * (occ - hi);
    return c;
  };

  const out: Week[] = [];
  for (let w = 0; w < weeks; w++) {
    let best: Week = [], bestCost = Infinity;
    for (let restart = 0; restart < 3 && bestCost > 0; restart++) {
      // Start from a balanced random deal: shuffle, then deal round the tables.
      const order = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const seats: Week = new Array(S).fill(-1);
      order.forEach((st, i) => { seats[(i % T) * size + Math.floor(i / T)] = st; });
      const cost = Array.from({ length: T }, (_, t) => tableCost(seats, t));
      let total = cost.reduce((x, y) => x + y, 0);
      let curBest = total, curSeats = seats.slice();
      for (let k = 0; k < steps && curBest > 0; k++) {
        const a = Math.floor(rand() * S), b = Math.floor(rand() * S);
        const ta = Math.floor(a / size), tb = Math.floor(b / size);
        if (ta === tb || (seats[a] < 0 && seats[b] < 0)) continue;
        [seats[a], seats[b]] = [seats[b], seats[a]];
        const ca = tableCost(seats, ta), cb = tableCost(seats, tb);
        const delta = ca + cb - cost[ta] - cost[tb];
        const temp = 30 * (1 - k / steps) + 0.05;
        if (delta <= 0 || rand() < Math.exp(-delta / temp)) {
          cost[ta] = ca; cost[tb] = cb; total += delta;
          if (total < curBest) { curBest = total; curSeats = seats.slice(); }
        } else {
          [seats[a], seats[b]] = [seats[b], seats[a]];
        }
      }
      if (curBest < bestCost) { bestCost = curBest; best = curSeats; }
    }
    out.push(best);
    for (const t of tablesOf(best, size)) {
      for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { h[t[i]][t[j]]++; h[t[j]][t[i]]++; }
    }
  }
  refine(out, h, apart, needsFront, o, rand);
  return out;
}

/** Whole-term pass: swaps in any week, scored on the full history, so early weeks can make room for late ones. */
function refine(weeks: Week[], h: number[][], apart: number[][], needsFront: boolean[], o: Options, rand: () => number) {
  const { size, n } = o;
  const T = tableCount(o), S = T * size, lo = Math.floor(n / T), hi = Math.ceil(n / T);
  const pc = (a: number, b: number) => { const c = h[a][b]; return apart[a][b] ? W.apart * c : c > 1 ? W.repeat * (c - 1) * (c - 1) : 0; };
  const side = (seats: Week, t: number) => {
    let c = 0, occ = 0;
    for (let i = t * size; i < t * size + size; i++) {
      const a = seats[i];
      if (a < 0) continue;
      occ++;
      if (needsFront[a] && t >= o.frontTables) c += W.front;
    }
    return c + (occ < lo ? W.uneven * (lo - occ) : 0) + (occ > hi ? W.uneven * (occ - hi) : 0);
  };
  const matesOf = (seats: Week, t: number, skip: number) => {
    const m: number[] = [];
    for (let i = t * size; i < t * size + size; i++) if (i !== skip && seats[i] >= 0) m.push(seats[i]);
    return m;
  };
  const move = (a: number, from: number[], to: number[], sign: 1 | -1, list: number[][]) => {
    for (const x of from) { h[a][x] -= sign; h[x][a] -= sign; list.push([a, x]); }
    for (const y of to) { h[a][y] += sign; h[y][a] += sign; list.push([a, y]); }
  };
  let total = 0;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) total += pc(a, b);
  if (total === 0) return;
  const steps = (o.effort ?? 120) * 15 * S * weeks.length;
  for (let k = 0; k < steps && total > 0; k++) {
    const w = Math.floor(rand() * weeks.length), seats = weeks[w];
    const i = Math.floor(rand() * S), j = Math.floor(rand() * S);
    const ti = Math.floor(i / size), tj = Math.floor(j / size);
    const a = seats[i], b = seats[j];
    if (ti === tj || (a < 0 && b < 0)) continue;
    const mi = matesOf(seats, ti, i), mj = matesOf(seats, tj, j);
    const pairs: number[][] = [];
    if (a >= 0) for (const x of [...mi, ...mj]) pairs.push([a, x]);
    if (b >= 0) for (const x of [...mi, ...mj]) pairs.push([b, x]);
    let before = side(seats, ti) + side(seats, tj);
    for (const [p, q] of pairs) before += pc(p, q);
    const scratch: number[][] = [];
    if (a >= 0) move(a, mi, mj, 1, scratch);
    if (b >= 0) move(b, mj, mi, 1, scratch);
    [seats[i], seats[j]] = [seats[j], seats[i]];
    let after = side(seats, ti) + side(seats, tj);
    for (const [p, q] of pairs) after += pc(p, q);
    const delta = after - before;
    const temp = 12 * (1 - k / steps) + 0.05;
    if (delta <= 0 || rand() < Math.exp(-delta / temp)) total += delta;
    else {
      [seats[i], seats[j]] = [seats[j], seats[i]];
      if (b >= 0) move(b, mj, mi, -1, scratch);
      if (a >= 0) move(a, mi, mj, -1, scratch);
    }
  }
}

/** Plain shuffling, the usual way: a fresh balanced random deal each week. Used as the baseline. */
export function shufflePlan(o: Options): Week[] {
  const T = tableCount(o), rand = rng(o.seed ^ 0x5eed);
  return Array.from({ length: o.weeks }, () => {
    const order = Array.from({ length: o.n }, (_, i) => i);
    for (let i = o.n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const seats: Week = new Array(T * o.size).fill(-1);
    order.forEach((st, i) => { seats[(i % T) * o.size + Math.floor(i / T)] = st; });
    return seats;
  });
}

export interface Stats {
  pairsMet: number; // distinct pairs who shared a table at least once
  pairsTotal: number; // n(n-1)/2
  pairsPossible: number; // most distinct pairs these weeks could reach
  repeats: number; // table-sharings beyond the first, summed over pairs
  apartBroken: number; // week-tables where a keep-apart pair sat together
  frontMissed: number; // student-weeks a front-row student was not in front
  met: number[]; // distinct classmates met, per student
}

export function stats(weeks: Week[], o: Options): Stats {
  const { n, size } = o;
  const h = history(weeks, n, size);
  let pairsMet = 0, repeats = 0;
  const met = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (i === j || h[i][j] === 0) continue;
    met[i]++;
    if (i < j) { pairsMet++; repeats += h[i][j] - 1; }
  }
  let perWeek = 0;
  if (weeks[0]) for (const t of tablesOf(weeks[0], size)) perWeek += (t.length * (t.length - 1)) / 2;
  const pairsTotal = (n * (n - 1)) / 2;
  let apartBroken = 0;
  for (const [a, b] of o.apart) if (a !== b) apartBroken += h[a][b];
  let frontMissed = 0;
  for (const seats of weeks) seats.forEach((st, s) => { if (st >= 0 && o.front.includes(st) && Math.floor(s / size) >= o.frontTables) frontMissed++; });
  return { pairsMet, pairsTotal, pairsPossible: Math.min(pairsTotal, perWeek * weeks.length), repeats, apartBroken, frontMissed, met };
}
