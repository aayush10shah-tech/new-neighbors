// Turning the teacher's typed lists into indexes. Names match case-insensitively.

export function parseRoster(text: string): { names: string[]; dupes: string[] } {
  const names: string[] = [], dupes: string[] = [], seen = new Set<string>();
  for (const raw of text.split(/\r?\n/)) {
    const name = raw.replace(/\s+/g, ' ').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) { dupes.push(name); continue; }
    seen.add(key); names.push(name);
  }
  return { names, dupes };
}

const finder = (names: string[]) => {
  const m = new Map(names.map((n, i) => [n.toLowerCase(), i] as const));
  return (s: string) => m.get(s.replace(/\s+/g, ' ').trim().toLowerCase());
};

/** One pair per line, written "Name / Name", "Name & Name", "Name, Name" or "Name and Name". */
export function parsePairs(text: string, names: string[]): { pairs: [number, number][]; unknown: string[] } {
  const find = finder(names), pairs: [number, number][] = [], unknown: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split(/\s*(?:\/|&|,|\+|\band\b)\s*/i).filter((p) => p.trim());
    if (parts.length !== 2) { unknown.push(line.trim()); continue; }
    const [a, b] = parts.map(find);
    if (a === undefined || b === undefined || a === b) { unknown.push(line.trim()); continue; }
    pairs.push([a, b]);
  }
  return { pairs, unknown };
}

/** One name per line. */
export function parseNames(text: string, names: string[]): { idx: number[]; unknown: string[] } {
  const find = finder(names), idx: number[] = [], unknown: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const i = find(line);
    if (i === undefined) unknown.push(line.trim());
    else if (!idx.includes(i)) idx.push(i);
  }
  return { idx, unknown };
}
