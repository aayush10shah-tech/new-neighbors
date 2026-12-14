import { describe, expect, it } from 'vitest';
import { plan, shufflePlan, stats, tablesOf, type Options } from '../src/seating';
import { parsePairs, parseNames, parseRoster } from '../src/parse';

const base: Options = { n: 24, size: 4, tables: 6, frontTables: 3, weeks: 6, apart: [[0, 1], [2, 3]], front: [7, 17], seed: 1 };

describe('plan', () => {
  const weeks = plan(base);
  const s = stats(weeks, base);

  it('seats every student exactly once each week', () => {
    for (const w of weeks) expect(w.filter((x) => x >= 0).sort((a, b) => a - b)).toEqual([...Array(24).keys()]);
  });
  it('never seats a keep-apart pair together and keeps front-row students in front', () => {
    expect(s.apartBroken).toBe(0);
    expect(s.frontMissed).toBe(0);
  });
  it('comes within a few pairs of the best possible (6 weeks x 3 new tablemates each)', () => {
    expect(s.repeats).toBeLessThanOrEqual(6);
    expect(s.pairsMet / s.pairsPossible).toBeGreaterThan(0.97);
  });
  it('meets more distinct classmates than plain shuffling', () => {
    const r = stats(shufflePlan(base), base);
    expect(s.pairsMet).toBeGreaterThan(r.pairsMet);
  });
  it('is deterministic for a seed', () => {
    expect(plan(base)).toEqual(weeks);
  });
  it('keeps tables balanced when the class does not divide evenly', () => {
    const o = { ...base, n: 22, apart: [], front: [] };
    for (const w of plan(o)) for (const t of tablesOf(w, 4)) expect([3, 4]).toContain(t.length);
  });
});

describe('parsing', () => {
  const { names, dupes } = parseRoster('Ava\n  ben \n\nAVA\nChloe Park');
  it('reads a roster and drops duplicates', () => {
    expect(names).toEqual(['Ava', 'ben', 'Chloe Park']);
    expect(dupes).toEqual(['AVA']);
  });
  it('reads pairs in several spellings and flags unknown names', () => {
    const r = parsePairs('ava / Ben\nChloe Park and ava\nAva & Zed', names);
    expect(r.pairs).toEqual([[0, 1], [2, 0]]);
    expect(r.unknown).toEqual(['Ava & Zed']);
  });
  it('reads a name list', () => {
    expect(parseNames('ben\nNobody\nBEN', names)).toEqual({ idx: [1], unknown: ['Nobody'] });
  });
});
