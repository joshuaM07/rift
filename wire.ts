// All compact peers receive the same ordered baseline. Events and terrain edits stay whole.
const rows = ["ps", "shots", "drops", "vaults"] as const;
type Row = Record<string, unknown>;
type Base = Partial<Record<typeof rows[number], Row[]>>;
export class Encoder {
  base: Base = {};
  encode(frame: any) {
    const out = { ...frame, delta: true };
    for (const key of rows) {
      const old = this.base[key];
      const next: Row[] = frame[key];
      this.base[key] = next.map(row => ({ ...row }));
      if (!old || old.length !== next.length) continue;
      const changes: Record<number, Row> = {};
      for (let i = 0; i < next.length; i++) {
        const row = next[i];
        for (const k in row)
          if (row[k] !== old[i][k]) (changes[i] ??= {})[k] = row[k];
      }
      out[key] = changes;
    }
    return JSON.stringify(out);
  }
}
export function expand(base: any, frame: any) {
  if (!frame.delta) return frame;
  delete frame.delta;
  for (const key of rows) {
    const patch = frame[key];
    if (Array.isArray(patch)) continue;
    const values = base[key].slice();
    for (const i in patch) values[i] = { ...values[i], ...patch[i] };
    frame[key] = values;
  }
  return frame;
}
