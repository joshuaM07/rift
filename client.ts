import { unlock, sound } from "./audio.ts";
import {
  Game,
  Land,
  idle,
  player,
  powers,
  colors,
  guns,
  W,
  H,
  move,
  type Pilot,
  type Input,
} from "./game.ts";
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const menu = document.querySelector("main")!,
  canvas = document.querySelector("canvas")!,
  ctx = canvas.getContext("2d")!;
const nick = el("nick"),
  code = el("code");
nick.value = localStorage.nick || "Pilot " + Math.floor(Math.random() * 900);
code.value = location.hash.slice(1).toUpperCase();
const choice = (name: string) =>
  (el(name) as unknown as HTMLSelectElement).selectedIndex;
const prefs = document.querySelector("dialog")!;
el("settings").onclick = () => {
  reset();
  prefs.showModal();
};
addEventListener("pointerdown", unlock);
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() => say("Offline cache unavailable"));
if (!navigator.onLine) say("Offline • practice available");
let color = 0,
  id = 1,
  local: Game | undefined,
  ws: WebSocket | undefined,
  state = new Game().state(),
  land = new Land(),
  token = "",
  pending: Input[] = [],
  me: Pilot | undefined,
  last = 0,
  timeout = 0;
let input = { ...idle },
  keys = new Set<string>(),
  mx = 0,
  my = 0,
  scale = 1,
  cx = 800,
  cy = 440;
function say(s: string) {
  el("msg").textContent = s;
  clearTimeout(timeout);
  timeout = setTimeout(() => (el("msg").textContent = ""), 2600);
}
colors.forEach((c, i) => {
  const b = document.createElement("button");
  b.style.background = c;
  b.onclick = () => {
    el("palette").children[color].setAttribute("data-on", "");
    (el("palette").children[color] as HTMLElement).style.outline = "";
    color = i;
    b.style.outline = "3px solid white";
  };
  el("palette").append(b);
  if (!i) b.click();
});
el("create").onclick = async () => {
  try {
    const r = await fetch("/new", { method: "POST" });
    if (!r.ok) throw Error();
    code.value = await r.text();
    join();
  } catch {
    say("Room service unavailable");
  }
};
el("join").onclick = () => join();
function send(m: any) {
  if (ws?.readyState === 1) ws.send(JSON.stringify({ ...m, version: 1 }));
}
function join() {
  if (ws && ws.readyState < 2) return;
  const key = code.value.trim().toUpperCase();
  if (!/^[A-F0-9]{10}$/.test(key)) return say("Enter a 10 character code");
  location.hash = key;
  localStorage.nick = nick.value;
  say(token ? "Reconnecting…" : "Connecting…");
  ws = new WebSocket(location.origin.replace("http", "ws") + "/r/" + key);
  ws.onopen = () =>
    send({
      type: "join",
      name: nick.value || "Pilot",
      c: color,
      power: choice("power"),
      token,
    });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.token) {
      id = m.id;
      token = m.token;
      say("");
      return;
    }
    receive(m);
  };
  ws.onclose = (e) => {
    reset();
    pending = [];
    if (e.code >= 4000 || !token) {
      token = "";
      menu.hidden = false;
      el("home").hidden = false;
      el("room").hidden = true;
      say(e.reason || "Connection failed");
    } else setTimeout(join, 1000);
  };
}
el("share").onclick = async () => {
  await navigator.clipboard.writeText(location.href);
  say("Invite copied");
};
el("start").onclick = () => {
  if (local) practice();
  else
    send({
      type: "start",
      mode: choice("mode"),
      bots: choice("roombots"),
      difficulty: choice("roomai"),
    });
};
el("solobots").onchange = () => {
  el("solo").textContent = choice("solobots")
    ? "Play vs bots"
    : "Solo practice";
};
el("solo").onclick = practice;
function practice() {
  local = new Game();
  local.ps = [player(1, nick.value, color, choice("power"))];
  local.host = 1;
  local.mode = 1;
  local.start(choice("solobots"), choice("soloai"));
  receive({ ...local.state(), full: [] });
}
let previous = state;
function receive(m: any) {
  if (m.full) {
    land = new Land();
    pending = [];
    for (const op of m.full) land.apply(op);
    paint();
  }
  for (const op of m.ops || [])
    if (op[0] > land.rev && land.apply(op)) paint(op);
  if (land.rev !== m.rev) {
    send({ type: "sync" });
    return;
  }
  previous = state;
  state = m;
  last = performance.now();
  canvas.dataset.rev = String(land.rev);
  const p = state.ps.find((p) => p.id === id);
  if (!p) return;
  if (m.phase !== 1) reset();
  me = { ...p };
  pending = pending.filter((i) => i.n > p.ack);
  if (!me.dead) for (const i of pending) move(me, i, land);
  menu.hidden = m.phase === 1;
  el("home").hidden = true;
  el("room").hidden = false;
  if (!menu.hidden) {
    const sorted = [...state.ps].sort((a, b) => b.k - a.k);
    el("mode").hidden = m.host !== id || !!local;
    el("roomopts").hidden = el("mode").hidden;
    const seats = 8 - state.ps.filter((p) => !p.bot).length;
    const bots = document.querySelector<HTMLSelectElement>("#roombots")!;
    bots.selectedIndex = Math.min(bots.selectedIndex, seats);
    Array.from(bots.options).forEach((o, i) => (o.disabled = i > seats));
    if (m.phase === 2 && previous.phase !== 2)
      sound(sorted[0].id === id ? "win" : "loss");
    el("heading").textContent =
      m.phase === 2
        ? "★ " + sorted[0].name + " wins"
        : "Paradise Lost • " + state.ps.length + "/8";
    el("list").innerText =
      sorted
        .map(
          (p) =>
            (p.id === m.host ? "♛ " : "") +
            p.name +
            (p.online ? "" : " (away)") +
            "　" +
            p.k +
            " KO · " +
            p.assists +
            " A",
        )
        .join("\n") +
      (m.phase === 2
        ? "\nCertified menace · " +
          sorted[0].name +
          "\nWingman · " +
          [...sorted].sort((a, b) => b.assists - a.assists)[0].name
        : "");
    el("share").hidden = !!local;
    el("share").textContent = "Invite　" + location.hash.slice(1);
    el("start").disabled = m.host !== id;
    el("start").textContent =
      m.host !== id
        ? "Waiting for host"
        : m.phase === 2
          ? "Rematch"
          : "Start riot";
  }
  for (const e of m.events || []) effect(e);
}
const pads = Array.from(document.querySelectorAll("#pads i"));
const fingers = new Map<number, number>();
const thrustKeys = ["KeyW", "Space"];
let jumpQueued = false,
  tap = false,
  touch = false,
  dir = 0,
  boost = false;
function reset() {
  jumpQueued = false;
  tap = false;
  fingers.clear();
  dir = 0;
  boost = false;
  keys.clear();
  input = { ...idle, n: input.n };
}
onblur = reset;
onkeydown = (e) => {
  if (!menu.hidden || prefs.open) return;
  if (thrustKeys.includes(e.code)) {
    e.preventDefault();
    // Preserve quick taps between simulation ticks.
    if (!e.repeat) jumpQueued = true;
  }
  keys.add(e.code);
  if (e.code === "KeyQ" && !e.repeat) input.q = true;
  if (e.code === "KeyE" && !e.repeat) input.e = true;
};
onkeyup = (e) => keys.delete(e.code);
function stick(e: PointerEvent) {
  mx = e.clientX;
  my = e.clientY;
  const k = fingers.get(e.pointerId);
  if (k === undefined || k > 1) return;
  const r = pads[k].getBoundingClientRect(),
    dx = mx - r.x - r.width / 2,
    dy = my - r.y - r.height / 2;
  if (!k) {
    dir = Math.max(-1, Math.min(1, dx / 32));
    boost = dy < -22;
  } else {
    input.f = Math.hypot(dx, dy) > 12;
    if (input.f) input.a = Math.atan2(dy, dx);
  }
}
canvas.onpointermove = stick;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  touch = e.pointerType === "touch";
  if (!touch) {
    stick(e);
    tap = input.f = true;
    return;
  }
  const k = pads.findIndex((b) => {
    const r = b.getBoundingClientRect();
    return (
      Math.hypot(
        e.clientX - r.x - r.width / 2,
        e.clientY - r.y - r.height / 2,
      ) <
      r.width * 0.64
    );
  });
  if (k < 0) return;
  fingers.set(e.pointerId, k);
  if (k === 3) input.q = true;
  if (k === 4) input.e = true;
  stick(e);
};
function release(e: PointerEvent) {
  const k = fingers.get(e.pointerId);
  if (k === 0) {
    dir = 0;
    boost = false;
  }
  if (k === 1 || e.pointerType !== "touch") input.f = false;
  fingers.delete(e.pointerId);
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    release;
canvas.onwheel = () => (input.e = true);
setInterval(() => {
  if (!me || state.phase !== 1 || (document.hidden && !local)) return;
  input.d = touch
    ? dir
    : Number(keys.has("KeyD") || keys.has("ArrowRight")) -
      Number(keys.has("KeyA") || keys.has("ArrowLeft"));
  input.j =
    jumpQueued || boost || [...fingers.values()].includes(2) ||
    thrustKeys.some((key) => keys.has(key));
  jumpQueued = false;
  if (me.jet) sound("jet");
  if (!touch)
    input.a = Math.atan2(
      (my - innerHeight / 2) / scale + cy - me.y,
      (mx - innerWidth / 2) / scale + cx - me.x,
    );
  input.n++;
  const held = input.f;
  input.f = held || tap;
  tap = false;
  if (input.f && !me.delay && !me.dead) recoil.set(id, performance.now());
  if (local) {
    local.inputs.set(id, { ...input });
    local.step();
    receive({
      ...local.state(),
      events: local.events.splice(0),
      ops: local.edits.slice(land.rev),
    });
  } else if (ws?.readyState === 1) {
    send({ ...input, type: "input" });
    pending.push({ ...input });
    if (pending.length > 8) pending.shift();
    if (!me.dead) move(me, input, land);
  }
  input.f = held;
  input.e = input.q = false;
}, 50);
const base = new Land();
const art = document.createElement("canvas");
art.width = W;
art.height = H;
const a = art.getContext("2d")!;
function paint(op?: number[]) {
  let [n, x, y, r] = op || [0, 800, 440, 900];
  for (
    let i = Math.max(0, x - r - 36) & ~3;
    i < Math.min(W, x + r + 36);
    i += 4
  )
    for (
      let j = Math.max(0, y - r - 36) & ~3;
      j < Math.min(H, y + r + 36);
      j += 4
    ) {
      if (!land.solid(i, j)) {
        a.clearRect(i, j, 4, 4);
        continue;
      }
      const f = Math.sin(
        Math.floor((i + j * 0.35) / 36) * 36 +
          Math.floor((j - i * 0.14) / 29) * 53,
      );
      const burnt = land.rev && base.solid(i, j - 4) && !land.solid(i, j - 4);
      a.fillStyle = burnt
        ? "#ffab49"
        : !land.solid(i, j - 4)
          ? "#deff76"
          : !land.solid(i, j - 12)
            ? "#63d953"
            : !land.solid(i, j - 20 + 4 * Math.sin(i * 0.2))
              ? "#129472"
              : !land.solid(i, j - 28)
                ? "#99535c"
                : !land.solid(i, j + 8)
                  ? "#151333"
                  : "hsl(" +
                    (255 + f * 10) +
                    " 38% " +
                    (21 + f * 5 + 3 * Math.sin(i + j)) +
                    "%)";
      a.fillRect(i, j, 4, 4);
    }
  a.save();
  a.beginPath();
  a.rect(
    Math.max(0, x - r - 36) & ~3,
    Math.max(0, y - r - 36) & ~3,
    2 * r + 72,
    2 * r + 72,
  );
  a.clip();
  const rand = (n: number) => Math.abs(Math.sin(n * 13.441) * 7447) % 1;
  a.globalCompositeOperation = "source-atop";
  for (let k = 0; k < 5600; k++) {
    const px = rand(k) * W,
      py = rand(k + 123) * H;
    if (
      Math.abs(px - x) > r + 80 ||
      Math.abs(py - y) > r + 80 ||
      !land.solid(px, py - 26)
    )
      continue;
    const size = rand(k + 53) * 21;
    a.fillStyle = [
      "#281936aa",
      "#62345888",
      "#ed888427",
      "#03062966",
      "#6775be55",
    ][k % 5];
    a.beginPath();
    a.moveTo(px - size, py + 6);
    a.lineTo(px + size, py - 6);
    a.lineTo(px + size * 0.4, py + size);
    a.fill();
  }
  a.globalCompositeOperation = "source-over";
  for (
    let i = Math.max(0, x - r - 64) & ~3;
    i < Math.min(W, x + r + 64);
    i += 4
  )
    for (
      let j = Math.max(0, y - r - 64) & ~3;
      j < Math.min(H, y + r + 64);
      j += 4
    ) {
      if (!land.solid(i, j) || land.solid(i, j - 4)) continue;
      const seed = i + j * 137,
        burn = base.solid(i, j - 4);
      for (let k = 0; k < 3; k++) {
        a.fillStyle = (
          burn
            ? ["#fc4c32", "#ffc159", "#fff7a6"]
            : ["#0c8069", "#36bd61", "#bdf85a"]
        )[k];
        a.beginPath();
        a.ellipse(
          i,
          j + 11 - k * 5,
          2 + rand(seed + k) * 3,
          3 + rand(seed + 12 + k) * (burn ? 3 : 10),
          rand(seed + k) * 1.8 - 0.9,
          0,
          7,
        );
        a.fill();
      }
      if (!burn && rand(seed) > 0.88) {
        a.fillStyle = "#ff7696";
        a.beginPath();
        a.arc(i, j - 5, 3, 0, 7);
        a.fill();
      }
    }
  a.restore();
}
const sky = new Image();
sky.src = "/sky.webp";
let fx: any[] = [];
let hitUntil = 0,
  kick = 0,
  flash = 0;
const recoil = new Map<number, number>();
function effect([kind, x, y, z, name, angle]: any[]) {
  if (kind === "drop") say(guns[z] + " incoming!");
  if (kind === "get" && name === id) say(guns[z] + " equipped");
  if (kind === "alarm") say(z === 4 ? "☢ NUKE • MOVE!" : "WORLD EATER");
  if (kind === "fire") recoil.set(name, performance.now());
  if (kind === "boom") {
    kick = z > 100 ? 14 : 7;
    flash = z > 100 ? 0.38 : 0.14;
  }
  if (kind === "hit" && name === id) kick = 4;
  if (kind === "hit" && z === id && name !== id)
    hitUntil = performance.now() + 150;
  if (kind === "alarm" || kind === "ko" || Math.hypot(x - cx, y - cy) < 740)
    sound(kind, z);
  if (fx.length > 128) fx.shift();
  if (kind === "ko") say(z + " ✦ " + name);
  fx.push({ kind, x, y, z, name, angle, t: performance.now() });
}
function box(x: number, y: number, w: number, h: number, c: string, r = 4) {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}
function label(s: string, x: number, y: number, size = 14) {
  ctx.fillStyle = "white";
  ctx.font = "900 " + size + "px system-ui";
  ctx.textAlign = "center";
  ctx.fillText(s, x, y);
}
const tint = ["#fbf5ad", "#ff983b", "#ff595f", "#65f5ff", "#faff56", "#ca89ff"];
function ring(
  x: number,
  y: number,
  r: number,
  c: string,
  width = 3,
  fill = false,
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.strokeStyle = ctx.fillStyle = c;
  ctx.lineWidth = width;
  if (fill) ctx.fill();
  else ctx.stroke();
}
function pilot(p: Pilot, t: number) {
  const c = colors[p.c],
    d = Math.cos(p.a) < 0 ? -1 : 1,
    ink = "#12142e";
  ctx.save();
  ctx.translate(p.x, p.y);
  box(-39, -52, 78, 19, ink + "de", 9);
  label(p.name.slice(0, 10), 0, -39, 11);
  box(-26, -34, 0.52 * p.h, 3, c);
  if (p.safe || p.buff) {
    const col = p.buff ? (p.power === 1 ? "#aa7aff" : "#fcff58") : "#62ffff";
    ring(0, 0, 30, col + "36", 1, true);
    ring(0, 0, 30 + Math.sin(t / 75) * 2, col, 2);
  }
  ctx.scale(d, 1);
  for (const k of [-1, 1])
    box(
      -6 + k * 7,
      10 + k * 4 * Math.sin(t / 68) * Math.min(1, Math.abs(p.v) / 9),
      12,
      11,
      ink,
    );
  if (p.jet) {
    box(-18, 8, 10, 18 + Math.random() * 18, "#2bebff");
    box(-16, 8, 6, 18, "white");
  }
  box(-21, -7, 12, 22, ink);
  box(-18, -4, 6, 14, "#ffad34");
  box(-14, -6, 29, 22, ink, 8);
  box(-10, -3, 21, 15, c);
  ctx.translate(0, Math.sin(t / 190) * 1.3);
  for (const k of [-1, 1]) {
    ctx.save();
    ctx.translate(k * 13, -20);
    ctx.rotate(k * 0.45);
    box(-6, -10, 12, 17, ink);
    box(-3, -7, 6, 11, c);
    ctx.restore();
  }
  box(-21, -24, 43, 31, ink, 14);
  box(-18, -22, 38, 26, c, 13);
  box(-13, -20, 18, 4, "#ffffffaa");
  box(-12, -17, 33, 18, ink, 9);
  for (const x of [-4, 10]) box(x, -13, 5, t % 3400 < 110 ? 2 : 9, "#adffff");
  ctx.rotate(d === 1 ? p.a : Math.PI - p.a);
  const fire = Math.max(0, 1 - (t - (recoil.get(p.id) ?? -500)) / 135);
  ctx.translate(-fire * 7, 0);
  if (fire) {
    ring(44, 0, fire * 13, "#ffb32ccc", 0, true);
    ring(45, 0, fire * 8, "white", 0, true);
  }
  if (p.g === 3) {
    box(18, -3, 39, 6, ink);
    box(12, -11, 16, 6, "#37cdee");
  }
  if (p.g === 2) box(24, 6, 11, 9, "#fc4353");
  if (p.g >= 4) {
    ring(32, 1, 14, ink, 0, true);
    ring(32, 1, 10, tint[p.g], 4);
  }
  box(3, -5, p.g ? 40 : 34, p.g ? 16 : 11, ink);
  box(8, -3, 22, 6, p.g ? tint[p.g] : "#adb7dc");
  box(12, 2, 11, 9, c);
  box(32, -6, 6, p.g ? 18 : 12, "#4d537b");
  ctx.restore();
}
function frame(t: number) {
  requestAnimationFrame(frame);
  if (!me || !menu.hidden) return;
  const w = innerWidth,
    h = innerHeight;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  scale = Math.max(w / 1500, h / 820, Math.min(w / 980, h / 550));
  const follow = (v: number, len: number, size: number) =>
    Math.max(size / 2, Math.min(len - size / 2, v));
  cx = follow(me.x, W, w / scale);
  cy = follow(me.y, H, h / scale);
  ctx.resetTransform();
  ctx.drawImage(sky, -cx * 0.04, -cy * 0.04, w + 65, h + 40);
  kick *= 0.86;
  flash *= 0.84;
  const jitter = el("still").checked || !el("shake").checked ? 0 : kick;
  ctx.translate(w / 2 + jitter * Math.sin(t), h / 2 + jitter * Math.cos(t));
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
  if (!el("low").checked)
    for (let i = 0; i < 64; i++) {
      const u = el("still").checked ? 0 : t * 0.017;
      ring(
        (i * 171 + u + cx * 0.53) % 1600,
        (i * 63 + Math.sin(i + u * 0.05) * 16 + cy * 0.45) % 880,
        1 + (i % 3),
        "#fffeb58a",
        0,
        true,
      );
    }
  ctx.drawImage(art, 0, 0);
  for (const b of state.fields) {
    const black = b.g === 5,
      r = black ? 245 : 226;
    ring(b.x, b.y, r, black ? "#45118144" : "#ff233342", 0, true);
    ring(b.x, b.y, r, black ? "#c892ff" : "#ff6058", 4);
    if (black) {
      for (let i = 0; i < 36; i++) {
        const a = i * 1.4 + t * 0.005,
          d = (i * 41 - ((t * 0.16) % 200) + 200) % 200;
        ring(
          b.x + Math.cos(a) * d,
          b.y + Math.sin(a) * d,
          4,
          "#fdbbff",
          0,
          true,
        );
      }
      ring(b.x, b.y, 42, "#140925", 0, true);
      ring(b.x, b.y, 43, "#f693ff", 7);
    } else {
      ring(b.x, b.y, (r * b.left) / 32, "#fff3a0");
      box(b.x - 54, b.y - 18, 108, 36, "#b50a38", 13);
      label("☢ " + (b.left / 20).toFixed(1), b.x, b.y + 6, 20);
    }
  }
  for (const d of state.drops) {
    if (d.wait > 59 || (d.wait && d.g < 4)) continue;
    const col = tint[d.g],
      dy = d.y + Math.sin(t / 270) * 4 - d.wait * 1.6;
    ctx.save();
    ctx.translate(d.x, dy);
    if (d.wait) {
      ring(0, d.wait * 1.6, 23, col);
      ctx.globalAlpha = 0.7;
    }
    ring(0, 0, 24 + Math.sin(t / 180) * 3, col + "66", 0, true);
    box(-17, -15, 34, 30, "#171432", 8);
    box(-14, -12, 28, 7, col);
    box(-4, -14, 8, 20, col);
    box(-49, -37, 98, 19, "#141531ec", 9);
    label(guns[d.g], 0, -24, 11);
    ctx.restore();
  }
  const blend = Math.min(1, (t - last) / 100);
  function interp<T extends { x: number; y: number }>(p: T, old?: T) {
    return !old || Math.hypot(old.x - p.x, old.y - p.y) > 120
      ? p
      : {
          ...p,
          x: old.x + (p.x - old.x) * blend,
          y: old.y + (p.y - old.y) * blend,
        };
  }
  for (const p of state.ps)
    if (!p.dead && p.online)
      pilot(
        p.id === id
          ? me
          : interp(
              p,
              previous.ps.find((o) => o.id === p.id),
            ),
        t,
      );
  for (const shot of state.shots) {
    const s = interp(
      shot,
      previous.shots.find(
        (o) =>
          o.id === shot.id &&
          o.life === shot.life + 2 &&
          o.g === shot.g &&
          o.v === shot.v,
      ),
    );
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(Math.atan2(s.w, s.v));
    box(-27, -2, 30, 4, "#fff494");
    if (s.g && s.g !== 2) {
      for (let i = 0; i < 8; i++)
        ring(-14 - i * 6, Math.sin(t + i) * 3, 4 + i, "#fff2d444", 0, true);
      box(-14, -6, 19, 12, tint[s.g]);
    }
    ctx.restore();
  }
  fx = fx.filter((f) => {
    const big = f.kind === "boom",
      hole = f.z === 142;
    const u = (t - f.t) / (big ? 760 : 300);
    if (u > 1) return false;
    ctx.save();
    ctx.globalAlpha = 1 - u;
    ctx.translate(f.x, f.y);
    if (f.kind === "ray") {
      ctx.strokeStyle = "#99ffff";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(f.z - f.x, f.name - f.y);
      ctx.stroke();
    } else if (f.kind === "fire") {
      ctx.rotate(f.angle);
      box(15, 8 + u * 32, 8, 4, "#ffc54e");
    } else {
      const radius = big ? f.z : 28,
        rad = radius * Math.sqrt(u);
      const col = hole ? "#ba59ff" : f.kind === "warp" ? "#a578ff" : "#ffa12c";
      if (big || f.kind === "warp") {
        ring(0, 0, rad * 1.4, col, 7);
        ring(0, 0, rad * 1.2, "#fff5ba");
        ring(0, 0, rad * 0.95, col + "77", 0, true);
        if (big && f.z > 180) {
          for (let i = -4; i <= 4; i++)
            ring(
              i * 26,
              -u * 190 + i * i * 2,
              48 + u * 9,
              "#ff783bcc",
              0,
              true,
            );
          box(-25, -u * 166, 50, u * 166, "#ffe688", 24);
        }
      }
      for (let i = 0; i < (el("low").checked ? 6 : big ? 44 : 11); i++) {
        const d = rad * (0.5 + (i % 9) * 0.14);
        ring(
          Math.sin(i * 13) * d,
          Math.cos(i * 13) * d + u * u * (big ? 90 : 24),
          big ? 2 + (i % 10) : 2,
          [col, "#fffcc8", "#663553", "#fb5d49"][i % 4],
          0,
          true,
        );
      }
    }
    ctx.restore();
    return true;
  });
  ctx.resetTransform();
  if (!el("dim").checked && flash > 0.01) {
    ctx.globalAlpha = flash;
    box(0, 0, w, h, "#fff1b7");
    ctx.globalAlpha = 1;
  }
  box(12, 12, 176, 64, "#10122ee6", 14);
  label(guns[me.g] + "   " + (me.g ? me.ammo : "∞"), 99, 34);
  box(24, 43, 1.5 * Math.max(0, me.h), 8, "#89ff72");
  box(24, 57, 1.5 * me.fuel, 6, "#45eeff");
  box(w / 2 - 65, 12, 130, 36, "#10122ee6", 18);
  label(
    Math.ceil((4200 - state.t) / 20) + "s   •   " + me.k + " KO",
    w / 2,
    35,
  );
  box(w - 202, 12, 136, 36, "#171631de", 18);
  label(
    powers[me.power] + " " + (me.cd ? Math.ceil(me.cd / 20) + "s" : "◆"),
    w - 134,
    35,
  );
  if (state.t < 125 && !touch && w > 730) {
    box(w / 2 - 264, h - 44, 528, 32, "#131331db", 16);
    label(
      "A / D   MOVE      W   JUMP / JET      CLICK   FIRE      E   SWAP      Q   POWER",
      w / 2,
      h - 23,
      13,
    );
  }
  if (touch) {
    const pos = pads[1].getBoundingClientRect();
    if (input.f)
      ring(
        pos.left + 46 + Math.cos(input.a) * 33,
        pos.top + 46 + Math.sin(input.a) * 33,
        11,
        "#60ffff",
        1,
        true,
      );
  }
  if (!touch) {
    ring(mx, my, 9, "#161331", 3);
    ring(mx, my, 8, t < hitUntil ? "#ff3863" : "white", t < hitUntil ? 5 : 2);
  }
  if (me.dead) label("Respawning…", w / 2, h / 2, 24);
}
requestAnimationFrame(frame);
