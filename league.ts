import type { Pilot } from "./game.ts";
export const points = (p: Pilot) =>
  (p.rush ? Math.floor(p.k / 3) : p.k) + p.bonus;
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
  const siege = ps.some(p=>p.team>=0);
  row(["PILOT", siege ? "CORE" : "PTS", "KO", "OUT", "AST", "DMG"], true);
  const order = ranked(ps);
  if (siege) order.sort((a,b)=>a.team-b.team || b.coreDamage-a.coreDamage || b.restored-a.restored);
  for (const p of order) {
    const r = row([
      (p.team === 0 ? "W · " : p.team === 1 ? "R · " : "") + p.name.slice(0, 14) + (p.online ? "" : " · away"),
      ...[siege ? p.coreDamage : points(p), p.k, p.deaths, p.assists, p.damage].map(String),
    ]);
    if (p.id === id) r.className = "mine";
    r.cells[0].style.borderLeft =
      "3px solid " +
      (p.team === 0 ? "#45eaff" : p.team === 1 ? "#ff496d" : [
        "#26edff",
        "#ff537e",
        "#ffbd34",
        "#a689ff",
        "#86fa43",
        "#ff8047",
        "#ff87ed",
        "#fff",
      ][p.c]);
  }
  parent.replaceChildren(t);
}
type Run = {
  name: string;
  score: number;
  mode: string;
  k: number;
  won: boolean;
};
type Career = {
  games: number;
  wins: number;
  kos: number;
  best: number;
  xp: number;
  captures: number;
  contracts: number[];
  history: Run[];
  trail: number;
};
const empty: Career = {
  games: 0,
  wins: 0,
  kos: 0,
  best: 0,
  xp: 0,
  captures: 0,
  contracts: [0, 0, 0],
  history: [],
  trail: 0,
};
export const trails = [
  ["Ion", 0, "#196bff", "#5ffcff"],
  ["Solar", 100, "#f83432", "#ffe465"],
  ["Spectre", 350, "#863dff", "#ff82e7"],
  ["Aurora", 800, "#118c86", "#92ff72"],
  ["Supernova", 1600, "#ff287e", "#ffea85"],
  ["Event Horizon", 2400, "#6225f5", "#ff4198"],
] as const;
export function career(): Career {
  try {
    const saved = JSON.parse(localStorage.getItem("rift-record") || "{}");
    return {
      ...empty,
      xp:
        (saved.kos || 0) * 5 + (saved.games || 0) * 20 + (saved.wins || 0) * 40,
      ...saved,
    };
  } catch {
    return { ...empty };
  }
}
export function gain(p: Pilot, won: boolean) {
  return 20 + p.trophies*30 + Math.floor((p.coreDamage + p.restored)/25) + 5 * p.k + 3 * p.assists + (won ? 40 : 0) + p.bonus * 6;
}
const goals = [
  ["Heavy hitter", 1200, "damage", 30],
  ["Wingman", 5, "assists", 45],
  ["Hot streak", 3, "rounds with a 3+ streak", 60],
] as const;

// Repeatable across matches. Carry extra progress into the next cycle.
export function settle(p: Pilot, progress: number[]) {
  const earned = [p.damage, p.assists, Number(p.best >= 3)];
  const completed: string[] = [];
  let bonus = 0;
  const next = goals.map(([title, target, , reward], i) => {
    const total = (progress[i] || 0) + earned[i];
    const count = Math.floor(total / target);
    if (count) completed.push(title + (count > 1 ? " ×" + count : ""));
    bonus += count * reward;
    return total % target;
  });
  return { next, bonus, completed };
}
export function record(p?: Pilot, won = false, mode = "Classic Riot") {
  const s = career();
  if (p) {
    s.games++;
    s.wins += Number(won);
    s.kos += p.k;
    s.best = Math.max(s.best, p.best);
    const result = settle(p, s.contracts);
    s.contracts = result.next;
    s.xp += gain(p, won) + result.bonus;
    if (p.rush) s.captures += p.bonus;
    s.history = [
      { name: p.name, score: points(p), mode, k: p.k, won },
      ...s.history,
    ]
      .sort((a, b) => b.score - a.score || b.k - a.k)
      .slice(0, 10);
    localStorage.setItem("rift-record", JSON.stringify(s));
  }
  return (
    "Pilot career  ›  LV " +
    (1 + Math.floor(s.xp / 200)) +
    "   •   " +
    s.wins +
    " wins   •   " +
    s.kos +
    " KOs"
  );
}
export function openCareer(dialog: HTMLDialogElement,weaponPanel?:()=>void) {
  const s = career();
  dialog.replaceChildren();
  const add = (tag: string, text: string) => {
    const e = document.createElement(tag);
    e.textContent = text;
    dialog.append(e);
    return e;
  };
  add("small", "PILOT CAREER    /    THIS DEVICE");
  add("h2", "Level " + (1 + Math.floor(s.xp / 200)) + "   ·   " + s.xp + " XP");
  const bar = add("progress", "") as HTMLProgressElement;
  bar.max = 200;
  bar.value = s.xp % 200;
  add("p", s.wins + (s.wins === 1 ? " win in " : " wins in ") + s.games +
    (s.games === 1 ? " match" : " matches") + "   •   " + s.kos + (s.kos === 1 ? " KO" : " KOs"));
  add("small", "JET TRAILS    /    LOCAL COSMETICS");
  const grid = add("div", "");
  trails.forEach(([name, cost, base, color], i) => {
    const b = document.createElement("button");
    b.disabled = s.xp < cost;
    b.textContent =
      name + (b.disabled ? " · " + cost + " XP" : s.trail === i ? " ✓" : "");
    b.style.background = "linear-gradient(105deg," + base + ",#17182e 78%)";
    b.style.borderColor = s.trail === i ? color : "transparent";
    b.onclick = () => {
      s.trail = i;
      localStorage.setItem("rift-record", JSON.stringify(s));
      openCareer(dialog,weaponPanel);
    };
    grid.append(b);
  });
  weaponPanel?.();
  add("small", "REPEATABLE CONTRACTS");
  goals.forEach(([title, target, unit, reward], i) => {
    add("p", title + "  ·  " + s.contracts[i] + "/" + target + " " + unit + "  ·  +" + reward + " XP");
    const progress = add("progress", "") as HTMLProgressElement;
    progress.max = target;
    progress.value = s.contracts[i];
  });
  add("small", "MEDALS");
  for (const [title, n, max] of [
    ["First win", s.wins, 1],
    ["Five KO streak", s.best, 5],
    ["Rift keeper", s.captures, 10],
    ["Centurion", s.kos, 100],
  ] as const) {
    const done = n >= max;
    add(
      "p",
      (done ? "◆  " : "◇  ") +
        title +
        "   ·   " +
        (done ? "Earned" : n + " / " + max),
    ).style.color = done ? "#ffdb67" : "#b9c6e4";
  }
  add("small", "TOP TEN   /   POINTS THEN KOs");
  if (!s.history.length) add("p", "Finish a match against a rival to place.");
  for (const [i, r] of s.history.entries())
    add(
      "p",
      i +
        1 +
        ".  " +
        r.name +
        "  ·  " +
        r.mode +
        "  ·  " +
        r.score +
        " pts  /  " +
        r.k +
        " KOs" +
        (r.won ? "  ♛" : ""),
    );
  add("button", "Back").onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
}
