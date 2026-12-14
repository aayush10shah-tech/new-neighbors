import { useEffect, useMemo, useState } from 'react';
import { history, plan, shufflePlan, stats, tableCount, tablesOf, type Options, type Week } from './seating';
import { parseNames, parsePairs, parseRoster } from './parse';

// Fictional sample class.
const SAMPLE = {
  roster: 'Ava\nBen\nChloe\nDev\nElif\nFinn\nGrace\nHiro\nIsla\nJonah\nKemi\nLeo\nMaya\nNico\nOmar\nPriya\nQuinn\nRosa\nSami\nTheo\nUma\nVictor\nWren\nYusuf',
  size: 4,
  perRow: 3,
  weeks: 6,
  apart: 'Leo / Finn\nChloe / Maya',
  front: 'Hiro\nRosa',
  seed: 1,
};
type Setup = typeof SAMPLE;
const KEY = 'new-neighbors:v1';
const load = (): Setup => {
  try { return { ...SAMPLE, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return SAMPLE; }
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(v) || a));

export default function App() {
  const [setup, setSetup] = useState<Setup>(load);
  const set = <K extends keyof Setup>(k: K, v: Setup[K]) => setSetup((s) => ({ ...s, [k]: v }));
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(setup)), [setup]);

  const { names, dupes } = useMemo(() => parseRoster(setup.roster), [setup.roster]);
  const apart = useMemo(() => parsePairs(setup.apart, names), [setup.apart, names]);
  const front = useMemo(() => parseNames(setup.front, names), [setup.front, names]);
  const n = names.length;
  const tables = tableCount({ n, size: setup.size, tables: 1 });
  const opts: Options = useMemo(() => ({
    n, size: setup.size, tables, frontTables: Math.min(setup.perRow, tables), weeks: setup.weeks,
    apart: apart.pairs, front: front.idx, seed: setup.seed,
  }), [n, setup.size, tables, setup.perRow, setup.weeks, apart.pairs, front.idx, setup.seed]);

  // Planning takes a fraction of a second; wait for typing to pause first.
  const [result, setResult] = useState<{ weeks: Week[]; o: Options } | null>(null);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    setBusy(true);
    const t = setTimeout(() => { setResult({ weeks: plan(opts), o: opts }); setBusy(false); }, 250);
    return () => clearTimeout(t);
  }, [opts]);

  const [week, setWeek] = useState(0);
  const [who, setWho] = useState<number | null>(null);
  const ready = result && result.o.n === n ? result : null;
  const w = ready ? Math.min(week, ready.weeks.length - 1) : 0;
  const st = useMemo(() => (ready ? stats(ready.weeks, ready.o) : null), [ready]);
  const base = useMemo(() => (ready ? stats(shufflePlan(ready.o), ready.o) : null), [ready]);
  const before = useMemo(() => (ready ? history(ready.weeks.slice(0, w), n, ready.o.size) : null), [ready, w, n]);
  const total = useMemo(() => (ready ? history(ready.weeks, n, ready.o.size) : null), [ready, n]);
  const sel = who !== null && who < n ? who : null;
  const frontShort = front.idx.length > opts.frontTables * opts.size;

  const tablesThisWeek = ready ? tablesOf(ready.weeks[w], ready.o.size) : [];
  const weekText = (k: number) => ready ? tablesOf(ready.weeks[k], ready.o.size).map((t, i) => `Table ${i + 1}: ${t.map((x) => names[x]).join(', ')}`).join('\n') : '';
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(`Week ${w + 1}\n${weekText(w)}`); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const csv = () => {
    if (!ready) return;
    const rows = [['Week', 'Table', 'Student']];
    ready.weeks.forEach((seats, k) => tablesOf(seats, ready.o.size).forEach((t, i) => t.forEach((x) => rows.push([`${k + 1}`, `${i + 1}`, names[x]]))));
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\r\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'seating-plan.csv'; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="page">
      <header className="mast">
        <h1>New Neighbors</h1>
        <p>A seating chart for every week of the unit, planned so each student sits with as many different classmates as possible.</p>
      </header>

      <div className="layout">
        <aside className="setup" aria-label="Class setup">
          <label className="field">
            <span>Class list <em>{n} students{dupes.length ? ` · ignored repeat: ${dupes.join(', ')}` : ''}</em></span>
            <textarea rows={9} value={setup.roster} onChange={(e) => set('roster', e.target.value)} spellCheck={false} />
          </label>
          <div className="nums">
            <label className="field"><span>Seats per table</span>
              <select value={setup.size} onChange={(e) => set('size', +e.target.value)}>{[2, 3, 4, 5, 6].map((k) => <option key={k}>{k}</option>)}</select>
            </label>
            <label className="field"><span>Tables per row</span>
              <input type="number" min={1} max={8} value={setup.perRow} onChange={(e) => set('perRow', clamp(+e.target.value, 1, 8))} />
            </label>
            <label className="field"><span>Weeks</span>
              <input type="number" min={1} max={20} value={setup.weeks} onChange={(e) => set('weeks', clamp(+e.target.value, 1, 20))} />
            </label>
          </div>
          <label className="field">
            <span>Keep apart <em>one pair per line, “Leo / Finn”</em></span>
            <textarea rows={3} value={setup.apart} onChange={(e) => set('apart', e.target.value)} spellCheck={false} />
            {apart.unknown.length > 0 && <small className="warn">Not matched to the class list: {apart.unknown.join('; ')}</small>}
          </label>
          <label className="field">
            <span>Front row <em>one name per line</em></span>
            <textarea rows={2} value={setup.front} onChange={(e) => set('front', e.target.value)} spellCheck={false} />
            {front.unknown.length > 0 && <small className="warn">Not matched to the class list: {front.unknown.join('; ')}</small>}
            {frontShort && <small className="warn">More front-row students than front-row seats; some will miss out.</small>}
          </label>
          <div className="row-btns">
            <button onClick={() => set('seed', setup.seed + 1)}>Draw a different plan</button>
            <button className="quiet" onClick={() => { setSetup(SAMPLE); setWho(null); }}>Sample class</button>
          </div>
          <p className="fine">Saved in this browser only. Nothing is uploaded.</p>
        </aside>

        <main className="sheet">
          {n < 2 ? <p className="empty">Type at least two names into the class list.</p> : !ready || !st || !base ? <p className="empty">Planning…</p> : (
            <>
              <section className={`score${busy ? ' stale' : ''}`} aria-label="How the plan does">
                <div><b>{st.pairsMet}</b><span>tablemate pairings over {ready.weeks.length} week{ready.weeks.length > 1 ? 's' : ''}</span></div>
                <div><b>{st.pairsPossible}</b><span>most these weeks allow{st.pairsPossible === st.pairsTotal ? ' (the whole class)' : ''}</span></div>
                <div className="vs"><b>{base.pairsMet}</b><span>a plain weekly shuffle gets</span></div>
                <div className={st.repeats ? 'red' : ''}><b>{st.repeats}</b><span>repeat sittings</span></div>
                <div className={st.apartBroken || st.frontMissed ? 'red' : ''}><b>{st.apartBroken + st.frontMissed}</b><span>rule breaks</span></div>
              </section>

              <nav className="weeks" aria-label="Weeks">
                {ready.weeks.map((_, k) => (
                  <button key={k} aria-pressed={k === w} onClick={() => setWeek(k)}>Week {k + 1}</button>
                ))}
              </nav>

              <section className="room" aria-label={`Room, week ${w + 1}`}>
                <h2 className="print-only">Week {w + 1}</h2>
                <div className="board">Front of room</div>
                <div className="tables" style={{ gridTemplateColumns: `repeat(${Math.min(setup.perRow, tables)}, minmax(0, 1fr))` }}>
                  {tablesThisWeek.map((t, i) => (
                    <div key={i} className={`table${i < ready.o.frontTables ? ' front' : ''}`}>
                      <div className="tno">Table {i + 1}</div>
                      <ul>
                        {t.map((x) => {
                          const again = before ? t.filter((y) => y !== x && before[x][y] > 0) : [];
                          const mine = sel !== null && (x === sel || t.includes(sel));
                          return (
                            <li key={x}>
                              <button className={`kid${x === sel ? ' me' : mine ? ' mate' : ''}`} onClick={() => setWho(x === sel ? null : x)}
                                title={again.length ? `Sat with ${again.map((y) => names[y]).join(', ')} before` : undefined}>
                                {names[x]}{again.length > 0 && <span className="again"> again</span>}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              <div className="row-btns">
                <button onClick={() => window.print()}>Print week {w + 1}</button>
                <button className="quiet" onClick={copy}>{copied ? 'Copied' : 'Copy as text'}</button>
                <button className="quiet" onClick={csv}>Download all weeks (CSV)</button>
              </div>

              {sel !== null && total && (
                <section className="person" aria-label={`${names[sel]}'s weeks`}>
                  <h2>{names[sel]} <span>has sat with {st.met[sel]} of {n - 1} classmates</span></h2>
                  <ol>
                    {ready.weeks.map((seats, k) => {
                      const t = tablesOf(seats, ready.o.size).find((tt) => tt.includes(sel)) ?? [];
                      return <li key={k}><b>Week {k + 1}</b> {t.filter((y) => y !== sel).map((y) => names[y]).join(', ') || 'alone'}</li>;
                    })}
                  </ol>
                  {st.met[sel] < n - 1 && <p className="fine">Not yet: {names.filter((_, y) => y !== sel && total[sel][y] === 0).join(', ')}</p>}
                </section>
              )}

              {total && <Grid names={names} h={total} sel={sel} onPick={setWho} />}
              <p className="fine">Click a name to follow that student. “again” marks a tablemate the student already sat with in an earlier week.</p>
            </>
          )}
        </main>
      </div>
      <footer className="fine">Made by Aayush Shah with the assistance of Claude Code · <a href="https://github.com/aayush10shah-tech/new-neighbors">source</a></footer>
    </div>
  );
}

/** Who has sat with whom: one square per pair, darker for more weeks together. */
function Grid({ names, h, sel, onPick }: { names: string[]; h: number[][]; sel: number | null; onPick: (i: number | null) => void }) {
  const n = names.length, c = Math.max(9, Math.min(18, Math.floor(560 / n))), L = 64;
  return (
    <section className="grid" aria-label="Who has sat with whom">
      <h2>Who has sat with whom</h2>
      <svg width={L + n * c + 2} height={L + n * c + 2} role="img" aria-label="Pair grid">
        {names.map((nm, i) => (
          <g key={i} className={sel === i ? 'on' : ''} onClick={() => onPick(sel === i ? null : i)}>
            <text x={L - 6} y={L + i * c + c * 0.72} textAnchor="end" fontSize={Math.min(11, c - 1)}>{nm.slice(0, 8)}</text>
            <text transform={`translate(${L + i * c + c * 0.72},${L - 6}) rotate(-60)`} fontSize={Math.min(11, c - 1)}>{nm.slice(0, 8)}</text>
          </g>
        ))}
        {names.map((_, i) => names.map((__, j) => {
          const v = i === j ? -1 : h[i][j];
          const fill = v < 0 ? '#d9d2bf' : v === 0 ? '#fffdf6' : v === 1 ? '#1f2a44' : '#c0392b';
          const dim = sel !== null && i !== sel && j !== sel;
          return <rect key={`${i}-${j}`} x={L + j * c} y={L + i * c} width={c - 1} height={c - 1} fill={fill} opacity={dim ? 0.25 : 1} />;
        }))}
      </svg>
      <p className="key"><i style={{ background: '#1f2a44' }} /> sat together once <i style={{ background: '#c0392b' }} /> twice or more <i style={{ background: '#fffdf6' }} /> not yet</p>
    </section>
  );
}
