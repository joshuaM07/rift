import type { Pilot } from "./game.ts";
export const points = (p: Pilot) => p.k + p.bonus;
export const ranked = (ps: Pilot[]) =>
  [...ps].sort(
    (a, b) =>
      points(b) - points(a) ||
      a.deaths - b.deaths ||
      b.damage - a.damage ||
      a.id - b.id,
  );
export function standings(parent: HTMLElement, ps: Pilot[], id: number) {
  const t = document.createElement("table");
  const row = (data: string[], head = false) => {
    const r = t.insertRow();
    for (const s of data) {
      const cell = document.createElement(head ? "th" : "td");
      cell.textContent = s;
      r.append(cell);
    }
    return r;
  };
  row(["PILOT", "PTS", "KO", "OUT", "AST", "DMG"], true);
  for (const p of ranked(ps)) {
    const r = row([
      p.name.slice(0, 14) + (p.online ? "" : " · away"),
      ...[points(p), p.k, p.deaths, p.assists, p.damage].map(String),
    ]);
    if (p.id === id) r.className = "mine";
    r.cells[0].style.borderLeft =
      "3px solid " +
      [
        "#26edff",
        "#ff537e",
        "#ffbd34",
        "#a689ff",
        "#86fa43",
        "#ff8047",
        "#ff87ed",
        "#fff",
      ][p.c];
  }
  parent.replaceChildren(t);
}
export function record(p?: Pilot, won = false) {
  const saved = JSON.parse(
    localStorage.getItem("rift-record") ||
      '{"games":0,"wins":0,"kos":0,"best":0}',
  );
  if (p) {
    saved.games++;
    saved.wins += Number(won);
    saved.kos += p.k;
    saved.best = Math.max(saved.best, p.best);
    localStorage.setItem("rift-record", JSON.stringify(saved));
  }
  return saved.games
    ? saved.wins +
        " wins  •  " +
        saved.kos +
        " KOs  •  Best streak " +
        saved.best
    : "Paradise Lost   /   Frontier";
}
