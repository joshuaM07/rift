import {Mode,modeNames as modes,teamModes} from "./modes.ts";
import { speeds, delays } from "./game.ts";
import {deployment} from "./forecast.ts";


import {skies,field} from "./panorama.ts";
import {portals,nodes,liftsByMap,sector as region,ringSize} from "./frontiers.ts";
const scars:number[][]=[];
const teams=(m:number)=>teamModes.includes(m);
const sides=(m:number)=>m===Mode.Infection?["Survivors","Infected"]:factions;

import {kits,hidden} from "./arsenal.ts";
import {gearArt,trace} from "./kitArt.ts";
import {watchUpdates} from "./updates.ts";
import {drawDistrict} from "./districts.ts";
import {clearFilm, finish, hasHighlight, playHighlight, replay, samplePose, skipFilm} from "./replay.ts";
import {title,type Impact} from "./finish.ts";
import {creditWeapon,masteryPanel,trim} from "./mastery.ts";
import {Quality,Cadence} from "./pacing.ts";
import { elbow, poseCycle, stepFall, tumble, type Fall } from "./motion.ts";
import {familiar,corrupted} from "./familiars.ts";
import {waterline,riftColumn,pets,hues,stages,forms,prototypes,jobs,mutations} from "./soul.ts";
import { wildlife, titanArt } from "./wild.ts";
import { anomalies, titans } from "./chaos.ts";
import { expand } from "./wire.ts";
import { weather, shock, clearWeather } from "./weather.ts";
import { spray, detonate } from "./spectacle.ts";
import { orbit, discharges } from "./orbit.ts";
import { sectorName, doors, crystals, lifts } from "./station.ts";
import { shards, beacon, radius, capture } from "./rush.ts";
import { glow, lamp, fracture, fragments, resetChips } from "./impact.ts";
import {
  points,
  ranked,
  standings,
  record,
  gain,
  settle,
  openCareer,
  career,
  trails,
} from "./league.ts";
import {
  foreground,
  invalidate,
  terrain,
  backdrop,
  minimap,
} from "./scenery.ts";
import { zone, gates, vents } from "./world.ts";
import { dist, banners, factions, integrity } from "./game.ts";
import { unlock, sound, intensity, environment } from "./audio.ts";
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
  ctx = canvas.getContext("2d", { alpha: false })!;
const nick = el("nick"),
  code = el("code");
nick.value = localStorage.nick || "Pilot " + Math.floor(Math.random() * 900);
code.value = location.hash.slice(1).toUpperCase();
const choice = (name: string) =>
  (el(name) as unknown as HTMLSelectElement).selectedIndex;
const prefs = document.querySelector("dialog")!;
el("settings").onclick = () => {
  reset();
  el("pausetitle").textContent = menu.hidden
    ? local
      ? "Paused"
      : "Online • match continues"
    : "Flight deck";
  prefs.showModal();
  prefs.scrollTop=0;
  if(local) environment(0,false,false);
};
addEventListener("pointerdown", unlock);
el("release").onclick=()=>el("settings").click();
watchUpdates();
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
let input: Input = { ...idle },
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
let huntFeedTimer=0;
let watchOnly=false,observing=false;
type ArenaInfo={queue:number[],waits:number[],gaps:number[][],score:number[],round:number};
let hunt:ArenaInfo|undefined;
const board = el("board");
el("record").textContent = record();
let trail = career().trail;
const helm = document.querySelector<HTMLSelectElement>("#helm")!;
helm.selectedIndex = Math.min(3,Math.max(0,Number(localStorage.helm)||0));
helm.onchange = () => localStorage.helm = String(helm.selectedIndex);
let rewardLine = "";
let lastKO = -Infinity, chain = 0, rival = -1;
let lastConfirm = -Infinity;
const profile = document.getElementById("career") as HTMLDialogElement;
el("record").onclick = () => openCareer(profile,()=>masteryPanel(profile,guns));
profile.onclose = () => {
  trail = career().trail;
};
for (const name of [
  "master",
  "sfx",
  "music",
  "dim",
  "still",
  "shake",
  "low",
  "adaptive",
  "killcam",
  "zoom",
  "power",
  "gadget","pet","mutation",
  "soloarena",
  "roomarena",
  "solomode",
  "solobots",
  "soloai",
  "mode",
]) {
  const node = el(name),
    key = "rr-" + name,
    stored = localStorage.getItem(key);
  if (stored !== null) {
    if (node.type === "checkbox") node.checked = stored === "true";
    else node.value = stored;
  }
  node.addEventListener("change", () =>
    localStorage.setItem(
      key,
      node.type === "checkbox" ? String(node.checked) : node.value,
    ),
  );
}
function modeHelp() {
  el("modehelp").textContent =
    choice("soloarena") === 1 && choice("solomode") < 3
      ? "Low gravity. Take cover when the coils glow red."
      : [
          "First to 15 KOs. Ride updrafts. Blast gold seams for rare gear.",
          "Faster legendary drops and half power cooldowns.",
          "Hunt the crown for double points. Hold it for 20s to score.",
          "Hold the moving rift alone for 4s or land 3 KOs for +1.",
          "Grab the pink core. Reach the green gate for +5. KOs give +1.",
          "Defend your core. Break theirs. Most core HP wins at timeout.",
          "Each KO upgrades your gun. Six kills win.",
          "Survive until time runs out. Death turns you infected.",
          "Take their flag home while yours is safe. First to three.",
          "One life. Stay inside the shrinking ring. Last survivor wins.",
        ][choice("solomode")];
}
modeHelp();
el("solomode").onchange = modeHelp;
el("soloarena").onchange = modeHelp;
(
  el("palette").children[Number(localStorage.rrColor) || 0] as HTMLElement
)?.click();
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
const enterHunt=(watch:boolean)=>{
  watchOnly=watch;code.value="MAURITIUS1";join();
};
el("queue").onclick=()=>enterHunt(false);
el("watch").onclick=()=>enterHunt(true);
el("classic").onclick=()=>{code.value="QUICKPLAY2";join()};
el("standDown").onclick=()=>{prefs.close();send({type:"line",play:false})};
el("line").onclick=()=>send({type:"line",play:!hunt?.queue.includes(id)});
el("exitHunt").onclick=()=>location.assign("/");

function send(m: any) {
  if (ws?.readyState === 1) ws.send(JSON.stringify({ ...m, version: 6 }));
}
let resyncAt = 0;
let attempts = 0;
function join() {
  if (ws && ws.readyState < 2) return;
  const key = code.value.trim().toUpperCase();
  if (key!=="MAURITIUS1"&&!/^QUICKPLAY[1-5]$/.test(key) && !/^[A-F0-9]{10}$/.test(key)) return say("Enter a 10 character code");
  (document.getElementById("roombots") as HTMLSelectElement).selectedIndex = 0;
  location.hash = key;
  token = sessionStorage.getItem("seat-" + key) || "";
  localStorage.nick = nick.value;
  localStorage.rrColor = color;
  say(token ? "Reconnecting…" : "Connecting…");
  ws = new WebSocket(location.origin.replace("http", "ws") + "/r/" + key);
  const socket = ws;
  latency = 0;
  let baseline: any;
  let heard = performance.now();
  const watchdog = setInterval(() => {
    if (socket !== ws || socket.readyState >= 2) return;
    if(document.hidden){heard=performance.now();return}
    if (baseline && !document.hidden && socket.bufferedAmount < 1024) send({type:"probe",stamp:performance.now()});
    // Connecting and receiving the initial terrain can take longer than a live tick gap.
    const deadline = socket.readyState === 0 ? 35000 : baseline ? 8000 : 15000;
    if (performance.now() - heard > deadline) {
      clearInterval(watchdog);
      socket.close(4100, "Retry");
      setTimeout(() => {
        if (socket === ws && socket.readyState === 2 && !local) {
          socket.onclose = null;
          disconnected(4100, "Connection stalled");
        }
      }, 1200);
    }
  }, 1500);
  ws.onopen = () => {
    if (socket !== ws) return;
    heard = performance.now();
    send({
      type: "join",watch:watchOnly,
      compact: true, tracks:true, light:true,
      helm: choice("helm"), skinTrail: trail,
      tactical: true,
      name: nick.value || "Pilot",
      c: color,
      power: choice("power"),pet:choice("pet"),mutation:choice("mutation"),kit:choice("gadget"),
      token,
    });
  };
  ws.onmessage = (e) => {
    if (socket !== ws) return;
    const m = JSON.parse(e.data);
    if (m.pong !== undefined) {
      if(state.phase!==1)heard=performance.now();
      latency = Math.round(performance.now()-m.pong);
      return;
    }
    if (m.order) {
      markPoint(m.order);
      return;
    }
    heard = performance.now();
    if (m.token) {
      id = m.id;
      token = m.token;
      sessionStorage.setItem("seat-" + key, token);
      say("");
      return;
    }
    attempts = 0;
    baseline = expand(baseline, m);
    receive(baseline);
  };
  ws.onclose = (e) => disconnected(e.code, e.reason);
  function disconnected(status: number, reason: string) {
    environment(0,false,false);
    clearInterval(watchdog);
    if (socket !== ws) return;
    reset();
    pending = [];
    if(status===4002&&!token&&/^QUICKPLAY[2-4]$/.test(key)){code.value="QUICKPLAY"+(+key[9]+1);join();return}
    if (!token || [4001, 4002, 4003, 4004, 4005].includes(status) || attempts >= 15) {
      token = "";
      sessionStorage.removeItem("seat-" + key);
      state.phase = 0;
      me = undefined;
      setGallery(false);hunt=undefined;el("standDown").hidden=true;
      menu.hidden = false;
      lock.hidden = true;
      ritual.hidden=prompt.hidden = true;
      el("home").hidden = false;
      el("room").hidden = true;
      if(status===4003&&key==="MAURITIUS1"){queueMicrotask(join);return}
      say(status===4002&&key==="MAURITIUS1"?"Hunt full • Try Quick play or retry shortly":reason || "Connection failed");
    } else {
      say("Reconnecting to room…");
      const delay = Math.min(5000, 450 * 2 ** attempts++);
      setTimeout(() => { if (socket === ws && !local) join(); }, delay);
    }
  }
}
el("share").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    say("Invite copied");
  } catch {
    window.prompt("Copy the invite", location.href);
  }
};
let reviewing=false;
el("review").onclick=()=>{
  if(!hasHighlight() || state.phase!==2)return;
  playHighlight(performance.now());reviewing=true;menu.hidden=true;
};
el("side").onchange=()=>send({type:"side",side:choice("side")-1});
el("start").onclick = () => {
  if (local) practice();
  else
    send({
      type: "start",unlimited:choice("fuelrule")===1,
      mode: choice("mode"),
      arena: choice("roomarena"),
      bots: choice("roombots"),
      difficulty: choice("roomai"),
      chaos: choice("roomchaos"),
    });
};
el("solobots").onchange = () => {
  el("solo").textContent = choice("solobots")
    ? "Play vs bots"
    : "Solo practice";
};
el("solo").onclick = practice;
function practice() {
  if (ws && ws.readyState < 2) return;
  id = 1;
  localStorage.nick = nick.value;
  localStorage.rrColor = color;
  local = new Game();
  local.ps = [player(1, nick.value, color, choice("power"))];
  local.living=true;local.ps[0].pet=choice("pet");local.ps[0].choice=choice("mutation");
  local.ps[0].kit=choice("gadget");
  local.ps[0].helm = choice("helm");
  local.host = 1;
  local.arena = choice("soloarena");
  local.mode = choice("solomode");
  local.start(choice("solobots"), choice("soloai"),choice("chaos"));
  receive({ ...local.state(), full: [] });
}
el("solo").textContent = choice("solobots") ? "Play vs bots" : "Solo practice";
// Render only. Reconciliation always uses the server pose and outstanding inputs.
let correctionX = 0, correctionY = 0, correctedAt = 0;
const quality=new Quality(), cadence=new Cadence();
const reducedFX=()=>el("low").checked || quality.level>0;
const remaining = (now: number) =>
  Math.max(0, Math.min(1, 1 - (now - correctedAt) / cadence.correction));
const drawnPilots = new Map<number, Pilot>();
const drawnShots = new Map<number, (typeof state.shots)[number]>();
let previous = state;
let localPrev: Pilot | undefined,
  stepAt = 0,
  deathBy = "",
  streakText = "",
  streakTime = 0;
const feed: { text: string; end: number }[] = [];
let wound = 0,
  woundAngle = 0;
const victories = new Map<number, number>();
const injuries = new Map<number, number>();
function remember() {
  if (me) {
    localPrev = { ...me };
    stepAt = performance.now();
  }
}
const chart = document.createElement("canvas");
chart.width = 640;
chart.height = 256;
type Marker = { call?:number; x:number; y:number; until:number; by:string };
let marker: Marker | undefined;
let latency = 0, fps = 0, sampled = 0, frames = 0;
let lastBoard = 0;
function markPoint(order: Marker) {
  marker = order;
  say(teams(state.mode) ? order.by + " • "+["Rally here","⚠ Danger","◆ Defend","➤ Attack"][order.call||0] : "Waypoint set");
  sound("ready");
}
chart.onpointerdown = e => {
  if (!me || state.phase !== 1) return;
  e.preventDefault();
  const rect = chart.getBoundingClientRect();
  const x = Math.round((e.clientX-rect.left)*W/rect.width);
  const y = Math.round((e.clientY-rect.top)*H/rect.height);
  if (!teams(state.mode)) markPoint({x,y,until:state.t+600,by:me.name});
  else if (local) {
    const order = local.rally(id,x,y);
    if (order) markPoint(order);
  } else send({type:"rally",x,y,call:e.shiftKey?1:e.altKey?2:e.ctrlKey?3:0});
};
function showScore() {
  if (!me || !menu.hidden) return;
  lastBoard = performance.now();
  board.hidden = false;
  standings(board, state.ps, id);
  const c = chart.getContext("2d")!;
  c.fillStyle = "#101b3a";
  c.fillRect(0, 0, 640, 256);
  minimap(c, 0, 0, 640);
  c.lineWidth = 2;
  c.strokeStyle = "#74f5ffa6";
  c.strokeRect(
    (cx - innerWidth / scale / 2) / (W / 640),
    (cy - innerHeight / scale / 2) / (W / 640),
    innerWidth / scale / (W / 640),
    innerHeight / scale / (W / 640),
  );
  const dot = (o: { x: number; y: number }, color: string, r: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(o.x / (W / 640), o.y / (W / 640), r, 0, Math.PI * 2);
    c.fill();
  };
  for (const [x, y, end] of state.arena>=2?liftsByMap[state.arena]:state.arena ? lifts : vents) {
    c.fillStyle = "#60d9ff";
    c.fillRect(x / 18 - 1, y / 18, 2, (end - y) / 18);
  }
  if (state.mode === Mode.Rush) {
    const b = beacon(state.t, state.arena);
    dot(b, "#ffe068", 7);
    dot({ x: b.nx, y: b.ny }, "#fff", 4);
  }
  for(const [i,f] of (state.flags||[]).entries())dot(f,i?"#ff506c":"#42ffea",8);
  for (const gate of state.arena>=2?portals[state.arena]:state.arena ? doors : gates) dot(gate, "#c28bff", 5);
  for (const v of state.vaults)
    if (v.ready <= state.t && me && dist(me, v) < 700) dot(v, "#ffce54", 4);
  for (const p of state.ps)
    if (p.online && !p.dead && p.id !== id && !concealed(p))
      dot(p, banners[p.team] || (p.id === state.crown ? "#ffeb65" : "#ff4c69"), 6);
  state.bases?.forEach((b,i) => {
    dot(b, banners[i], 11);
    dot(b, "#101531", 7);
    dot(b, banners[i], 4);
  });
  if (state.core) {
    const c = state.core;
    chart.getContext("2d")!.save();
    const pen = chart.getContext("2d")!;
    pen.strokeStyle = "#ffabdf";
    pen.setLineDash([5, 5]);
    pen.beginPath();
    pen.moveTo(c.x / 18, c.y / 18);
    pen.lineTo(c.exit.x / 18, c.exit.y / 18);
    pen.stroke();
    pen.restore();
    dot(c.exit, "#78ff83", 9);
    dot(c, "#ff46de", 10);
  }
  if(state.mana)dot(state.mana,"#f967ff",10);
  if (state.titan) dot(state.titan,"#ff8c35",10);
  dot(me, "#49ffdf", 7);
  if (marker && state.t < marker.until) {
    dot(marker,"#191227",12);
    dot(marker,"#ffdf49",9);
    dot(marker,"#191227",4);
  }
  const stats = document.createElement("div");
  stats.className = "telemetry";
  stats.textContent = (teams(state.mode) ? touch?"Tap map to rally":"Click rally • Shift danger • Alt defend • Ctrl attack" : "Tap map for waypoint") +
    "   •   " + (fps || "–") + " FPS" + (quality.level ? " • AUTO "+(quality.level===2?"ECO":"LITE") : "") + (local ? "   •   SOLO" : "   •   " +
    (latency ? latency+" ms RTT" : "measuring…"));
  board.append(stats,chart);
  const caption = document.createElement("small");
  caption.textContent =
    hunt?"Infected +5 • Mana +8 • Rift +1 • Rival +1 • Team kill −3":state.mode === Mode.Siege ? "W • Wardens (cyan)     R • Ravagers (red)     ◎ • Core" :
    state.core ? "PINK   Core   •   GREEN   Extraction   •   RED   Rival" :
    "BLUE   Lift   •   GOLD   Vault    •    PURPLE   Gate    •    RED   Rival";
  board.append(caption);
}
function receive(m: any) {
  if (m.full) {
    drawnPilots.clear();
    drawnShots.clear();
    land = new Land(m.arena);
    localPrev = undefined;
    fx = [];
    rewardLine = "";
    marker = undefined;
    lastKO = lastConfirm = -Infinity;
    hitUntil = wound = chain = 0;
    rival = -1;
    clearWeather();
    injuries.clear();
    recoil.clear();
    falls.length=0;
    clearFilm();reviewing=false;
    lastVy.clear();
    landings.clear();
    victories.clear();
    resetChips();
    feed.length = 0;
    streakTime = 0;
    deathBy = "";
    board.hidden = true;
    pending = [];
    for (const op of m.full) land.apply(op);
    paint();
  }
  for (const op of m.ops || [])
    if (op[0] === land.rev + 1) {
      if (
        !reducedFX() &&
        !el("still").checked &&
        Math.hypot(op[1] - cx, op[2] - cy) < 1300
      )
        if(op[3]>0)fracture(land, op[1], op[2], op[3]);
      if (land.apply(op)) paint(op);
    }
  if (land.rev !== m.rev) {
    if (performance.now() >= resyncAt) {
      resyncAt = performance.now() + 1000;
      send({ type: "sync" });
    }
    return;
  }
  previous = state;
  // Start the next interpolation where the last one actually reached on early packets.
  if (!local && !m.full && m.phase === 1) {
    previous = {
      ...state,
      ps: state.ps.map((p) => drawnPilots.get(p.id) ?? p),
      shots: state.shots.map((s) => drawnShots.get(s.uid) ?? s),
    };
  }
  if (m.full) previous = m;
  if(m.full)scars.length=0;
  state = m;
  const arrival=performance.now();
  cadence.sample(!local && !m.full && m.phase===1 ? arrival-last : 0);
  last=arrival;
  canvas.dataset.arena = String(state.arena);
  canvas.dataset.mode=String(state.mode);
  canvas.dataset.rev = String(land.rev);
  hunt=m.hunt;
  const active=state.ps.find(p=>p.id===id);
  if(hunt){
    setGallery(!active);
    if(observing)galleryStatus(hunt);
    if(active&&m.full)say(factions[active.team]+" • Highest score wins • Rival +1 / Ally −3");
  }
  el("standDown").hidden=!hunt||!active;
  const p=active||(observing?observer:undefined);
  if(!p)return;
  environment(p.y,m.arena===1,m.phase===1 && !document.hidden);
  if (m.phase !== 1) reset();
  intensity(
    m.phase === 1 &&
      (state.t > 3600 ||
        state.ps.some((o) => o.id !== id && !o.dead && dist(o, p) < 670)),
  );
  if (me && me.cd > 0 && !p.cd) sound("ready");
  if (me?.dead && !p.dead)
    fx.push({ x: p.x, y: p.y, t: performance.now(), kind: "warp" });
  if (!hunt&&state.t === 3600 && previous.t < 3600) say("30 SECONDS LEFT");
  if (local && !m.full) remember();
  if(!p.dead && me?.dead) skipFilm();
  if(m.phase===1 && el("killcam").checked && !el("still").checked) for(const pilot of m.ps) samplePose(pilot);
  const predicted = me;
  me = { ...p };
  pending = pending.filter((i) => i.n > p.ack);
  if (!me.dead && !state.vaults.some((v) => v.owner === id))
    if(!me.ritual&&state.mana?.owner!==id)for (const i of pending) move(me, i, land,state.t,state.unlimited,state.living);
  if (!local && !m.full && predicted && !predicted.dead && !me.dead &&
      m.phase === 1 && dist(predicted, me) < 55) {
    const weight = remaining(last);
    correctionX = correctionX * weight + predicted.x - me.x;
    correctionY = correctionY * weight + predicted.y - me.y;
    correctedAt = last;
    if (Math.hypot(correctionX, correctionY) > 55) correctionX = correctionY = 0;
    if (localPrev) {
      localPrev.x += me.x - predicted.x;
      localPrev.y += me.y - predicted.y;
    }
  } else {
    correctionX = correctionY = 0;
    if (!local) localPrev = undefined;
  }
  menu.hidden = m.phase === 1 || (reviewing && m.phase===2);
  el("home").hidden = true;
  el("room").hidden = false;
  if (!menu.hidden) {
    const sorted = ranked(state.ps);
    if(state.mode===Mode.LastStanding||state.mode===Mode.GunGame)sorted.sort((a,b)=>Number(b.id===state.winner)-Number(a.id===state.winner));
    const quick=!local && /^QUICKPLAY[1-5]$/.test(code.value.toUpperCase());
    el("start").hidden=quick;
    el("mode").hidden = quick || m.host !== id || !!local;
    el("roomchaos").hidden = el("mode").hidden;
    el("roomarena").hidden = el("mode").hidden;
    el("side").hidden=quick||!!local;
    el("fuelrule").hidden=el("mode").hidden;
    el("roomopts").hidden = el("mode").hidden;
    const seats = Math.max(0,8 - state.ps.filter((p) => !p.bot).length);
    const bots = document.querySelector<HTMLSelectElement>("#roombots")!;
    if (m.full || previous.host !== state.host || previous.phase !== state.phase)
      bots.selectedIndex = 0;
    bots.selectedIndex = Math.max(0, Math.min(bots.selectedIndex, seats));
    Array.from(bots.options).forEach((o, i) => (o.disabled = i > seats));
    if (m.phase === 2 && previous.phase !== 2 && !m.full) {
      const won = teams(state.mode) ? p.team === state.winner : state.mode>=Mode.GunGame?p.id===state.winner: sorted[0].id === id;
      sound(won ? "win" : "loss");
      if (sorted.length > 1) {
        const before = career();
        const result = settle(p, before.contracts);
        const earned = gain(p, won) + result.bonus;
        const unlocked = trails.filter(([, cost]) => before.xp < cost && before.xp + earned >= cost);
        rewardLine = ["+" + earned + " XP", ...(p.trophies ? [p.trophies+" titan rewards"] : []), ...result.completed,
          ...unlocked.map(([name]) => name + " trail unlocked")].join("  •  ");
        el("record").textContent = record(p, won, modes[m.mode]);
      }
    }
    el("heading").textContent =
      m.phase === 2
        ? state.mode>=Mode.Siege&&state.winner<0?"Draw":teams(state.mode)?sides(state.mode)[state.winner] + " win"
        : sorted.length === 1
          ? "Practice complete"
          : sorted[0].name + " wins"
        : "Private room • " + state.ps.filter(p=>!p.bot).length + "/15";
    if (m.phase === 2) {
      standings(el("list"), state.ps, id);
      const medal = document.createElement("small");
      const best = [...sorted].sort((a, b) => b.best - a.best)[0];
      medal.textContent = best.best
        ? "Longest streak • " + best.name + " × " + best.best
        : "No eliminations";
      if (state.mode === Mode.Siege) {
        const breaker = [...sorted].sort((a,b)=>b.coreDamage-a.coreDamage)[0];
        medal.textContent = state.bases.map((b,i)=>factions[i]+" "+b.hp+" HP").join(" • ") +
          (breaker.coreDamage ? "  •  Top raid: "+breaker.name+" "+breaker.coreDamage : "") +
          (p.restored ? "  •  Repaired "+p.restored : "");
      }
      if (rewardLine) medal.textContent += "   •   " + rewardLine;
      el("list").append(medal);
      const podium=document.createElement("div");
      podium.className="podium";
      sorted.slice(0,3).forEach((pilot,i)=>{
        const step=document.createElement("b");step.textContent=["★ ","2  ","3  "][i]+pilot.name+" • "+pilot.k+" KO";
        podium.append(step);
      });
      el("list").prepend(podium);
    } else
      el("list").innerText = sorted
        .map(
          (p) =>
            (p.id === m.host ? "♛ " : "") +
            p.name +
            (p.online ? "" : " (away)"),
        )
        .join("\n");
    if(quick){
      const waiting=state.ps.filter(p=>p.online).length<2;
      el("heading").textContent=(m.phase===2?el("heading").textContent+" • ":"Quick Play • ")+
        (waiting?"Waiting for a rival…":"Next round in 8s");
    }
    el("share").hidden = !!local || quick;
    el("share").textContent = "Invite　" + location.hash.slice(1);
    el("start").disabled = m.host !== id;
    el("start").textContent =
      m.host !== id
        ? "Waiting for host"
        : m.phase === 2
          ? "Rematch"
          : "Start riot";
  }
  if (!board.hidden && performance.now()-lastBoard >= 150) showScore();
  updateAccess();
  // Blend predicted muzzle paths into confirmed projectiles without moving hitboxes.
  for(const [uid,q] of handoff)if(arrival-q.t>140)handoff.delete(uid);
  if(!local&&traces.length)for(const s of m.shots){
    if(s.id!==id||s.bounce||previous.shots.some(o=>o.uid===s.uid))continue;
    const q=traces.find(q=>q.g===s.g&&Math.cos(q.a-Math.atan2(s.w,s.v))>.999);
    if(!q)continue;
    const d=Math.min(q.end,30+speeds[q.g]*Math.max(0,arrival-q.start)/50);
    const x=q.x+Math.cos(q.a)*d-s.x,y=q.y+Math.sin(q.a)*d-s.y;
    if(Math.hypot(x,y)<260)handoff.set(s.uid,{x,y,t:arrival});
  }
  for (const e of m.events || []) effect(e);
  if(m.phase!==1) el("review").hidden=m.phase!==2 || !hasHighlight() || el("still").checked || !el("killcam").checked;
}
if (
  code.value &&
  performance
    .getEntriesByType("navigation")
    .some((n) => (n as PerformanceNavigationTiming).type === "reload") &&
  sessionStorage.getItem("seat-" + code.value)
)
  queueMicrotask(join);
else if(new URLSearchParams(location.search).get("mu")==="watch"){
  sessionStorage.removeItem("seat-MAURITIUS1");
  queueMicrotask(()=>enterHunt(true));
}
function action(key: number) {
  if (local) local.interact(id, key);
  else send({ type: "interact", key });
}
const prompt = el("access"),
  lock = el("lock");
const ritual=el("ritual");
ritual.onclick=()=>action(5);
prompt.onclick = () => action(0);
Array.from(lock.querySelectorAll("button")).forEach(
  (b, i) => (b.onclick = () => action(i + 1)),
);
function updateAccess() {
  const v = state.vaults.find((v) => v.owner === id);
  lock.hidden = !menu.hidden || !v || !!me?.dead;
  ritual.hidden=prompt.hidden=true;
  if (!me || me.dead || !menu.hidden) return;
  if (v) {
    const signs = ["", "◆", "▲", "●"];
    el("sequence").innerText = [...v.code]
      .map((c, i) => (i < v.step ? "✓" : signs[+c]))
      .join("  ");
    el("seconds").innerText =
      "MATCH THE RUNES  ·  " +
      Math.max(0, (v.until - state.t) / 20).toFixed(1) +
      "s";
    return;
  }
  if(state.living){
    const gate=(state.arena>=2?portals[state.arena]:state.arena?doors:gates).some(o=>dist(o,me!)<74);
    const steal=state.ps.some(q=>q.ritual&&q.id!==id&&(me!.team<0||q.team!==me!.team)&&dist(q,me!)<76&&land.visible(q,me!));
    const special=me.nap>state.t&&me.gems?"Revive pet ◆ 1":steal?"Hijack ritual":gate&&me.gems>=3?"Summon Wyrm ◆ 3":null;
    if(special){
      ritual.hidden=false;ritual.disabled=!!me.ritual;
      ritual.textContent=me.ritual?"Summoning "+Math.ceil((me.ritual-state.t)/20)+"s":(touch?"":"G • ")+special;if(me.ritual)return;
    }
  }
  const home = state.bases?.[me.team];
  if (home && me.gems && home.hp < integrity && state.t < 4200 &&
      dist(me, home)<105 && land.visible(me,home)) {
    prompt.hidden = prompt.disabled = false;
    if(state.t-home.hit<60){prompt.disabled=true;prompt.textContent="Repair in "+Math.ceil((60-state.t+home.hit)/20)+"s";return}
    prompt.textContent = (touch ? "" : "F • ")+"Repair +"+Math.min(150,integrity-home.hp)+" HP  ◆ 1";
    return;
  }
  const box = state.vaults.find(
    (b) =>
      dist(b, me!) < 90 &&
      land.visible(me!, b) &&
      !b.owner &&
      b.ready <= state.t,
  );
  const gate = (state.arena>=2?portals[state.arena]:state.arena ? doors : gates).some((b) => dist(b, me!) < 76);
  const drop = state.drops.find(
    (d) => d.g !== 6 && !d.wait && dist(d, me!) < 85 && land.visible(me!, d),
  );
  if (!box && !gate && drop) {
    prompt.hidden = false;
    prompt.disabled = false;
    prompt.textContent = (touch ? "" : "F • ") + "Equip " + guns[drop.g];
    return;
  }
  if (!box && !gate) return;
  prompt.hidden = false;
  prompt.disabled = !box && !me.gems;
  prompt.textContent =
    (touch ? "" : "F  •  ") +
    (box ? "Crack vault" : me.gems ? "Cross rift  ◆ 1" : "Requires a rift gem");
}
function gem(x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.shadowColor = "#32ffef";
  ctx.shadowBlur = 15;
  box(-13, -13, 26, 26, "#ccffff", 2);
  box(-10, -10, 20, 20, "#00cfa8", 1);
  box(-9, -9, 9, 9, "#fff", 1);
  ctx.restore();
}
function landmarks(t: number) {
  for (const b of state.vaults) {
    if (Math.abs(b.x - cx) > 1000 || Math.abs(b.y - cy) > 580) continue;
    ctx.save();
    ctx.translate(b.x, b.y);
    const color = b.owner
      ? "#ff5352"
      : b.ready > state.t
        ? "#716786"
        : "#ffcf49";
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    box(-28, -15, 56, 36, "#201533", 6);
    ctx.shadowBlur = 0;
    box(-25, -12, 50, 13, color);
    box(-25, 5, 50, 12, "#84412a");
    for (const x of [-21, 15]) box(x, -14, 6, 34, color);
    box(-7, -3, 14, 14, "#2d183a");
    box(-3, 0, 6, 7, color);
    box(-39, -43, 78, 20, "#15112bea", 8);
    label(
      b.owner
        ? "EXPOSED"
        : b.ready > state.t
          ? Math.ceil((b.ready - state.t) / 20) + "s"
          : "VAULT",
      0,
      -29,
      11,
    );
    ctx.restore();
  }
  for (const b of state.arena>=2?portals[state.arena]:state.arena ? doors : gates) {
    if (Math.abs(b.x - cx) > 1000 || Math.abs(b.y - cy) > 580) continue;
    ctx.save();
    ctx.translate(b.x, b.y);
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 58);
    glow.addColorStop(0, "#04001d");
    glow.addColorStop(0.55, "#512bb7de");
    glow.addColorStop(0.68, "#64fff1");
    glow.addColorStop(1, "#833dff00");
    ctx.scale(0.72, 1);
    box(-60, -60, 120, 120, glow as unknown as string);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      box(-9, 39 + Math.sin(i + t / 360) * 3, 18, 12, "#251949", 2);
      box(-6, 40, 12, 3, "#70faff");
    }
    ctx.restore();
  }
}
function hazards(t: number, w: number, h: number) {
  for (const [i, s] of (state.arena>=2?nodes[state.arena]:state.arena ? crystals : shards).entries()) {
    if (Math.abs(s.x - cx) > w / 2 + 70 || Math.abs(s.y - cy) > h / 2 + 70)
      continue;
    const fuse = state.fuses.find((f) => f.index === i);
    if (!fuse && state.spent.includes(i)) continue;
    const pulse = Math.sin(t * 0.005 + i),
      hot = fuse && fuse.left % 4 < 2;
    ctx.save();
    ctx.translate(s.x, s.y);
    if (fuse) {
      ring(0, 0, 94, "#ff272644", 1, true);
      ring(0, 0, 94, "#ff725d", 2);
      ring(0, 0, 20 + fuse.left * 3, "#fff2a6", 2);
    }
    glow(ctx, 0, 0, 42 + 4 * pulse, hot ? "#ffca4cd9" : "#ff114886");
    ctx.translate(0, pulse * 2);
    cut("#32122e", 0, -23, 17, -3, 11, 13, 0, 22, -14, 10, -16, -4);
    cut(
      hot ? "#fff9d5" : "#ff3958",
      0,
      -19,
      13,
      -3,
      9,
      10,
      0,
      17,
      -11,
      8,
      -12,
      -3,
    );
    cut("#ffb277", 0, -19, -1, -3, -12, -3);
    cut("#9e1646", -1, -3, 13, -3, 0, 17);
    cut("#fffac8", 0, -12, 4, -1, 0, 6, -4, -1);
    for (const sign of [-1, 1]) {
      ctx.scale(sign, 1);
      cut("#30122e", 8, -9, 18, -11, 17, 6, 9, 11, 6, 7, 11, 0);
      cut("#ffc846", 11, -6, 16, -8, 15, 1, 11, 4);
    }
    ctx.restore();
  }
  if (state.mode !== Mode.Rush) return;
  const b = beacon(state.t, state.arena),
    col =
      state.control < 0
        ? "#ff655d"
        : state.control === id
          ? "#5bffcd"
          : "#ffe068";
  ctx.save();
  ctx.translate(b.x, b.y);
  ring(0, 0, radius, col + "19", 1, true);
  ctx.setLineDash([16, 8]);
  ctx.lineDashOffset = -t * 0.022;
  ring(0, 0, radius, col, 3);
  ctx.setLineDash([]);
  for (let i = 0; i < 16; i++) {
    const a = t * 0.001 + (i * Math.PI) / 8;
    const x = radius * Math.cos(a),
      y = radius * Math.sin(a);
    box(x - 1, y - 9, 2, 18, col);
  }
  glow(ctx, 0, 0, 82, col + "60");
  ctx.rotate(t * 0.001);
  for (let j = 0; j < 4; j++) {
    ctx.rotate(Math.PI / 2);
    cut(col, -14, -20, 0, -37, 14, -20, 0, -26);
  }
  ctx.restore();
}
function rushHud(w: number, h: number) {
  const b = beacon(state.t, state.arena),
    owner = state.ps.find((p) => p.id === state.control);
  const col =
    state.control < 0
      ? "#ff8268"
      : state.control === id
        ? "#5bffcd"
        : "#ffe068";
  const text =
    state.control < 0
      ? "CONTESTED"
      : owner
        ? (owner.id === id ? "HOLD" : owner.name.slice(0, 10)) +
          " • " +
          ((capture - state.held) / 20).toFixed(1) +
          "s"
        : "TAKE THE RIFT";
  box(w / 2 - 100, 64, 200, 28, "#15132cf5", 9);
  label(text + "  /  " + Math.ceil(b.left / 20) + "s", w / 2, 81, 11);
  box(w / 2 - 90, 86, (180 * state.held) / capture, 3, col);
  objectiveArrow(w, h, b, col);
}

function heistHud(w: number, h: number) {
  const c = state.core!;
  const mine = c.carrier === id;
  const target = mine ? c.exit : c;
  const col = mine ? "#78ff83" : "#ff46de";
  const action = mine ? "EXTRACT  +5" : c.carrier ? "INTERCEPT" : "TAKE CORE";
  const left = Math.ceil((c.until - state.t) / 20);
  box(w / 2 - 94, 64, 188, 28, "#15132cf5", 9);
  label(action + "   /   " + left + "s", w / 2, 81, 12);
  box(w / 2 - 86, 86, 172 * Math.max(0, c.until - state.t) / 900, 3, left <= 8 ? "#ff6247" : col);
  objectiveArrow(w, h, target, col);
}

function fortress(t: number) {
  state.bases.forEach((base,i) => {
    if (Math.abs(cx-base.x)*scale > innerWidth/2+220 ||
        Math.abs(cy-base.y)*scale > innerHeight/2+220) return;
    const col = banners[i], hp = base.hp/integrity;
    const hot = state.t - base.hit < 5;
    ctx.save();
    ctx.translate(base.x,base.y);
    const edge = "#0b102c", metal = i ? "#793454" : "#296792";
    // Recessed power cradle and paired shield pylons.
    cut(edge,-112,41,-71,25,71,25,112,41,83,61,-83,61);
    cut(metal,-102,41,-65,30,65,30,102,41,80,51,-80,51);
    for (const side of [-1,1]) {
      ctx.save();
      ctx.scale(side,1);
      cut(edge,48,42,65,-39,87,-63,96,16,80,46);
      cut(metal,56,36,70,-33,84,-48,88,15,77,36);
      cut(col,63,15,72,-30,82,-41,74,11);
      for (let j=0;j<3;j++) box(33+j*14,44,9,4,col);
      ctx.restore();
    }
    glow(ctx,0,0,95,col+"99");
    for(let n=0;n<8;n++) {
      ctx.rotate(Math.PI/4);
      cut(n < Math.ceil(hp*8) ? col : metal,-14,-55,14,-55,10,-48,-10,-48);
    }
    ring(0,0,43,edge,1,true);
    const u = Math.sin(t/390)*23;
    cut(col,0,-40,36,-6,0,38,-36,-6);
    cut("#ffffffac",0,-40,u,0,-36,-6);
    cut("#170c4b88",u,0,36,-6,0,38);
    cut(hot?"#fff":col,0,-22,17,0,0,21,-17,0);
    if (i) cut(edge,-15,-12,0,-4,15,-12,0,15);
    else cut(edge,-15,6,0,-12,15,6,0,0);
    // Fractures accumulate as the core loses integrity. Repairs seal them.
    ctx.save();
    for (let n=0; n<Math.floor((1-hp)*7); n++) {
      ctx.rotate(2.4);
      cut(edge,-2,-37,6,-26,2,-22,8,-11,-3,-23,1,-27);
      cut("#fff6b8",0,-33,4,-26,0,-23,2,-27);
    }
    ctx.restore();
    if (!reducedFX() && t && (hp < 0.35 || hot)) {
      for (let n=0; n<12; n++) {
        const f = ((t/660+n*0.173)%1);
        const a = n*2.4+t/1500;
        ctx.globalAlpha = 1-f;
        const r = 40 + f*62;
        box(Math.cos(a)*r, Math.sin(a)*r-f*f*46, 3, 7, "#ffe889");
      }
      ctx.globalAlpha = 1;
    }
    box(-80,-93,160,29,edge,8);
    label((me?.team===i?"DEFEND":"DESTROY")+" • "+factions[i].toUpperCase(),0,-76,11);
    box(-72,-71,144*hp,4,hp < 0.35 ? "#ffdd5e" : col);
    if (i === me?.team && hp < 1 && state.t < 4200) {
      const wait = Math.ceil((60-state.t+base.hit)/20);
      box(-80,67,160,23,edge,6);
      label(wait > 0 ? "REPAIR LOCK  "+wait+"s" : "REPAIR  ◆ 1   /   +"+Math.min(150, integrity-base.hp),0,83,11);
    }
    ctx.restore();
  });
}

function heistWorld(t: number) {
  const c = state.core!;
  const phase = el("still").checked ? 0 : t / 420;
  ctx.save();
  ctx.translate(c.exit.x, c.exit.y);
  glow(ctx, 0, 0, 105, "#42ff9780");
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 46 + i * 5, 70 + i * 5, 0, phase + i * 2.1, phase + i * 2.1 + 4);
    ctx.strokeStyle = ["#106858", "#58ffa4", "#ddfff4"][i];
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const y = (i - 1) * 19 - 4 * Math.sin(phase * 2);
    cut("#85ffac", -22, y + 8, 0, y - 6, 22, y + 8, 0, y);
  }
  box(-53, -108, 106, 22, "#101330e6");
  label("EXTRACT +5", 0, -92, 13);
  ctx.restore();
  ctx.save();
  ctx.translate(c.x, c.y + 6 * Math.sin(phase * 2) - (c.carrier ? 82 : 0));
  if (c.carrier) ctx.scale(0.64, 0.64);
  glow(ctx, 0, 0, 72, "#ff39e5bf");
  const seam = Math.sin(phase) * 12;
  cut("#260b42", 0,-34, 26,-5, 0,32, -26,-5);
  cut("#ff53e5", 0,-29, 21,-5, 0,27, -21,-5);
  cut("#9328dc", seam,-3, 21,-5, 0,27);
  cut("#fff2ff", 0,-29, seam,-3, -21,-5);
  cut("#ffacee", -21,-5, seam,-3, 0,27);
  ctx.rotate(phase);
  for (const side of [-1,1]) {
    ctx.scale(side, side);
    cut("#ff83e6", -14,-39, 0,-46, 14,-39, 0,-41);
  }
  ctx.restore();
}

function objectiveArrow(w: number, h: number, b: {x:number;y:number}, col: string) {
  const dx = (b.x - cx) * scale,
    dy = (b.y - cy) * scale;
  if (Math.abs(dx) < w / 2 - 40 && Math.abs(dy) < h / 2 - 76) return;
  const k = Math.min((w / 2 - 55) / Math.abs(dx), (h / 2 - 108) / Math.abs(dy));
  ctx.save();
  ctx.translate(w / 2 + dx * k, h / 2 + dy * k);
  ctx.rotate(Math.atan2(dy, dx));
  cut("#211733", 23, 0, -10, -17, -4, 0, -10, 17);
  cut(col, 18, 0, -6, -12, 0, 0, -6, 12);
  ctx.restore();
}

function concealed(p:Pilot){
  return hidden(p) && p.id!==id && (p.team<0 || me?.team!==p.team);
}
function compass(w: number, h: number) {
  if (!me) return;
  const mw = w < 800 ? 114 : 160,
    x = w - mw - 14,
    y = 60;
  box(x - 4, y - 5, mw + 8, mw * 0.4 + 26, "#100d26d9", 10);
  minimap(ctx, x, y, mw);
  const dot = (p: { x: number; y: number }, col: string, r: number) =>
    ring(x + (p.x / W) * mw, y + (p.y / H) * mw * 0.4, r, col, 1, true);
  let nearest: Pilot | undefined, crown: Pilot | undefined;
  let best = Infinity;
  for(const [i,f] of (state.flags||[]).entries())dot(f,i?"#ff506c":"#42ffea",5);
  if(hunt&&!state.mana&&!state.titan)dot(beacon(state.t,state.arena),"#ffda43",6);
  if(state.mode===Mode.LastStanding)dot({x:5760,y:2304},"#fff",4);
  if (state.mode === Mode.Rush) dot(beacon(state.t, state.arena), "#ffe068", 5);
  for (const p of state.ps) {
    if (!p.online || p.dead || concealed(p)) continue;
    if (p.id === state.crown) crown = p;
    if (p.id === id) continue;
    dot(p, "#160e28", 4);
    dot(p, banners[p.team] || "#ff5374", 3);
    if (p.team >= 0 && p.team === me.team) continue;
    const distance = dist(me, p);
    if (distance < best) {
      best = distance;
      nearest = p;
    }
  }
  if (crown) dot(crown, "#ffd03b", 5);
  if (!me.dead) {
    const self = me;
    const target = crown && crown.id !== id ? crown : nearest;
    if (
      target &&
      (Math.abs(target.x - cx) * scale > w / 2 ||
        Math.abs(target.y - cy) * scale > h / 2)
    ) {
      const angle = Math.atan2(target.y - self.y, target.x - self.x);
      const x = w / 2 + (self.x - cx) * scale + Math.cos(angle) * 86;
      const y = h / 2 + (self.y - cy) * scale + Math.sin(angle) * 86;
      ctx.save();
      ctx.translate(
        Math.max(24, Math.min(w - 24, x)),
        Math.max(24, Math.min(h - 24, y)),
      );
      ctx.rotate(angle);
      cut("#150d33", 16, 0, -8, -12, -4, 0, -8, 12);
      cut(
        target === crown ? "#ffda53" : banners[target.team] || "#ff5374",
        12,
        0,
        -5,
        -8,
        -1,
        0,
        -5,
        8,
      );
      ctx.restore();
    }
  }
  if (state.core) {
    dot(state.core.exit, "#78ff83", 5);
    dot(state.core, "#ff46de", 6);
  }
  state.bases?.forEach((base,i) => {
    dot(base, banners[i], 7);
    dot(base, "#101531", 4);
    dot(base, banners[i], 2);
  });
  if(state.mana)dot(state.mana,"#f967ff",6);
  for(const p of state.ps)if(p.asc>state.t&&!p.dead)dot(p,"#ffe44a",6);
  if (state.titan) dot(state.titan,"#ff8c35",5);
  if (marker) dot(marker,"#ffdf49",4);
  dot(me, state.mode === Mode.Siege ? "#ffffff" : "#76ffeb", 3.5);
  label(
    (state.arena>=2?region.bind(null,state.arena):state.arena ? sectorName : zone)(me.x, me.y) + "  ◆ " + me.gems,
    x + mw / 2,
    y + mw * 0.4 + 14,
    mw < 130 ? 9 : 11,
  );
}

const pads = Array.from(document.querySelectorAll("#pads i"));
const sticks=[0,1].map(()=>({active:false,map:false,aimed:false,since:0,x:0,y:0,dx:0,dy:0}));
const fingers = new Map<number, number>();
const thrustKeys = ["KeyW", "Space"];
let jumpQueued = false,
  tap = false,
  touch = matchMedia("(pointer: coarse)").matches,
  dir = 0,
  boost = false;
// Local visuals only. Server snapshots own impacts, damage and ammo.
let nextFlash=0, reportUntil=0;
const handoff=new Map<number,{x:number,y:number,t:number}>();
const traces:{x:number,y:number,a:number,g:number,start:number,end:number,n:number}[]=[];
function reset() {
  handoff.clear();traces.length=0;nextFlash=0;reportUntil=0;
  jumpQueued = false;
  tap = false;
  fingers.clear();
  for(const stick of sticks)stick.active=false;
  dir = 0;
  boost = false;
  board.hidden = true;
  keys.clear();
  input = { ...idle, n: input.n };
}
onblur = reset;
onkeydown = (e) => {
  if(e.code==="Space" && (me?.dead || reviewing) && skipFilm()){e.preventDefault();return}
  if (observing||!menu.hidden || prefs.open) return;
  if (e.code === "Tab") {
    e.preventDefault();
    showScore();
    return;
  }
  if (e.code === "Escape" && lock.hidden) {
    e.preventDefault();
    el("settings").click();
    return;
  }
  if(!e.repeat && lock.hidden && e.code==="KeyR")input.useKit=true;
  if(!e.repeat && lock.hidden && e.code==="KeyX")input.melee=true;
  if (e.code.startsWith("Shift") && !e.repeat && lock.hidden) input.dash = true;
  if(!e.repeat&&e.code==="KeyG"&&!ritual.hidden)action(5);
  if (!e.repeat && e.code === "KeyF" && !prompt.hidden) {
    action(0);
    return;
  }
  if (!lock.hidden) {
    if (!e.repeat && ["1", "2", "3", "Escape"].includes(e.key))
      action(e.key === "Escape" ? 4 : Number(e.key));
    return;
  }
  if (thrustKeys.includes(e.code)) {
    e.preventDefault();
    // Preserve quick taps between simulation ticks.
    if (!e.repeat) jumpQueued = true;
  }
  keys.add(e.code);
  if (e.code === "KeyQ" && !e.repeat) input.q = true;
  if (e.code === "KeyE" && !e.repeat) input.e = true;
};
onkeyup = (e) => {
  keys.delete(e.code);
  if (e.code === "Tab") board.hidden = true;
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) reset();
});
function stick(e: PointerEvent) {
  mx = e.clientX;
  my = e.clientY;
  const k = fingers.get(e.pointerId);
  if (k === undefined || k > 1) return;
  const pad=sticks[k];
  const dx=mx-pad.x,dy=my-pad.y,d=Math.hypot(dx,dy);
  if(pad.map&&d<9)return;
  pad.map=false;
  const ratio=Math.min(1,46/Math.max(1,d));
  pad.dx=dx*ratio;pad.dy=dy*ratio;
  // Follow long swipes so reversing never requires dragging back across the display.
  pad.x=mx-pad.dx;pad.y=my-pad.dy;
  if(!k){
    dir=Math.abs(dx)<5?0:Math.max(-1,Math.min(1,dx/32));
    boost=dy < -14;
    input.dive=dy>21;
  }else{
    if(d>5){if(!pad.aimed)tap=true;input.a=Math.atan2(dy,dx);pad.aimed=true;input.f=true}
    else if(pad.aimed)input.f=true;
  }
}
canvas.onpointermove = stick;
canvas.onpointerdown = (e) => {
  if((me?.dead || reviewing) && skipFilm())return;
  canvas.setPointerCapture(e.pointerId);
  touch = e.pointerType === "touch";
  const radarWidth = innerWidth < 800 ? 114 : 160;
  const mapTap=((Math.abs(e.clientX - innerWidth / 2) < 67 && e.clientY < 51) ||
      (e.clientX >= innerWidth-radarWidth-14 && e.clientX <= innerWidth-14 &&
       e.clientY >= 60 && e.clientY <= 60+radarWidth*0.4));
  if(mapTap&&(!touch||!board.hidden)){
    board.hidden ? showScore() : (board.hidden = true);
    return;
  }
  if (!board.hidden) { board.hidden = true; return; }
  if (!touch) {
    stick(e);
    tap = input.f = true;
    return;
  }
  const button=pads.findIndex(b=>{
    const r=b.getBoundingClientRect();
    return Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<=r.width/2;
  });
  const k=button<0?Number(e.clientX>=innerWidth/2):button+3;
  if(k<2){
    if(sticks[k].active)return;
    Object.assign(sticks[k],{active:true,map:mapTap,aimed:false,since:performance.now(),x:e.clientX,y:e.clientY,dx:0,dy:0});
    if(k===1){
      input.a=Math.atan2(e.clientY-innerHeight/2,e.clientX-innerWidth/2);
    }
  }
  fingers.set(e.pointerId, k);
  if (k === 3) input.q = true;
  if (k === 4) input.e = true;
  if (k === 5) input.dash = true;
  if(k===6)input.useKit=true;
  if(k===7)input.melee=true;
  stick(e);
};
function release(e: PointerEvent) {
  const k = fingers.get(e.pointerId);
  if(k===0||k===1){
    const pad=sticks[k];pad.active=false;
    if(e.type==="pointerup"){
      if(pad.map)showScore();
      else if(k===1&&!pad.aimed)tap=true;
    }
  }
  if (k === 0) {
    dir = 0;
    boost = false;
    input.dive = false;
  }
  if(k===1&&e.type==="pointercancel")tap=false;
  if (k === 1 || e.pointerType !== "touch") input.f = false;
  fingers.delete(e.pointerId);
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    release;
canvas.onwheel = () => (input.e = true);
setInterval(() => {
  if (observing||!me || state.phase !== 1 || document.hidden || (prefs.open && local))
    return;
  if (!touch) input.dive = keys.has("KeyS") || keys.has("ArrowDown");
  input.d = touch
    ? dir
    : Number(keys.has("KeyD") || keys.has("ArrowRight")) -
      Number(keys.has("KeyA") || keys.has("ArrowLeft"));
  input.j =
    jumpQueued ||
    boost ||
    thrustKeys.some((key) => keys.has(key));
  jumpQueued = false;
  if (me.jet) sound("jet");
  if (!touch)
    input.a = Math.atan2(
      (my - innerHeight / 2) / scale + cy - me.y,
      (mx - innerWidth / 2) / scale + cx - me.x,
    );
  input.n++;
  if(sticks[1].active&&!sticks[1].map&&performance.now()-sticks[1].since>=65){
    sticks[1].aimed=true;input.f=true;
  }
  const held = input.f;
  input.f = held || tap;
  tap = false;
  if (input.f && !me.delay && !me.dead && lock.hidden)
    recoil.set(id, performance.now());
  if (local) {
    // Local state shares objects with the simulation. Preserve the last pose for rendering.
    state = {
      ...state,
      ps: state.ps.map((p) => ({ ...p })),
      shots: state.shots.map((s) => ({ ...s })),
    };
    local.inputs.set(id, { ...input });
    local.step();
    receive({
      ...local.state(),
      events: local.events.splice(0),
      ops: local.edits.slice(land.rev),
    });
  } else if (ws?.readyState === 1 && ws.bufferedAmount < 4096) {
    remember();
    send({ ...input, type: "input" });
    const now=performance.now(),g=me.g;
    if(input.f&&!me.dead&&lock.hidden&&!me.ritual&&state.mana?.owner!==id&&now>=nextFlash&&
      me.delay<=pending.length+1){
      nextFlash=now+50*(me.asc>state.t||me.mutGun===g&&me.mutant>=0?Math.ceil(delays[g]*.7):delays[g]);
      effect(["fire",me.x,me.y,g,id,input.a,"preview"]);
      for(const k of g===2?[-.21,-.14,-.07,0,.07,.14,.21]:me.mutant===4&&me.mutGun===g?[-.11,0,.11]:[0]){
        const a=input.a+k;
        let end=0;
        while(end<(g===3?900:speeds[g]*5)&&!land.solid(me.x+Math.cos(a)*end,me.y+Math.sin(a)*end))end+=4;
        traces.push({x:me.x,y:me.y,a,g,start:now,end,n:input.n});
      }
    }
    pending.push({ ...input });
    if (pending.length > 8) pending.shift();
    if (!me.dead && lock.hidden&&!me.ritual&&state.mana?.owner!==id) move(me, input, land,state.t,state.unlimited,state.living);
  }
  input.f = held;
  delete input.useKit;delete input.melee;
  input.dash = input.e = input.q = false;
}, 50);
function paint(op?: number[]) {
  invalidate(land, op);
}
let fx: any[] = [];
let hitUntil = 0,
  kick = 0,
  flash = 0;
const falls:Fall[]=[];
const recoil = new Map<number, number>();
function effect([kind, x, y, z, name, angle, sourceX, sourceY, detail]: any[]) {
  const now = performance.now();
  if(kind==="fire"&&name===id&&!local&&sourceX!=="preview"){
    const n=traces.find(q=>q.g===z)?.n;
    if(n!==undefined){
      for(let i=traces.length-1;i>=0;i--)if(traces[i].n===n)traces.splice(i,1);
      return;
    }
    if(me){x=me.x;y=me.y}
  }
  if(kind==="ko"&&observing&&(sourceX===id||now>=reportUntil)){
    const ticker=el("huntFeed");
    if(sourceX===id){
      reportUntil=now+4800;
      const cause=detail?title(detail):"ELIMINATED";
      const weapon=detail?.g!=null?" • "+guns[detail.g]:"";
      const from=detail?.fromX;
      ticker.textContent=cause+weapon+(angle?" • "+z:detail?.owner===id?" • Self":"")+
        (from==null?"":from<x?"  ← left":"  right →");
    }else ticker.textContent=z+"   ✦   "+name;
    ticker.hidden=false;
    clearTimeout(huntFeedTimer);
    huntFeedTimer=window.setTimeout(()=>ticker.hidden=true,sourceX===id?4800:2600);
  }
  if(kind==="soul"){
    if(!z||z===id){say(name);sound(!z?"riftcall":"chain")}
    return;
  }
  if(kind==="fang"){
    if(Math.abs(x-cx)<1150&&Math.abs(y-cy)<790){
      if(fx.length<120)fx.push({kind,x,y,z,name,angle,owner:sourceX,t:now});
      sound("chirp",z,(x-cx)/850);
    }
    return;
  }
  if(kind==="prize" && name===id)say("STARFALL • Next gadget fires a triple strike");
  if(kind==="kit"){
    if(Math.hypot(x-cx,y-cy)<960 || Math.hypot(angle-cx,sourceX-cy)<960){
      if(fx.length>=128)fx.shift();
      fx.push({kind,x,y,z,name,angle,sourceX,t:now});
      sound(z===4?"precision":z===0?"dash":z>=7?"land":"fire",z>=7?18:0,(x-cx)/700);
    }
    return;
  }
  if (kind === "awaken" || kind === "slain" || kind === "storm") {
    say(kind==="storm" ? anomalies[z]+" • 12 seconds" : kind==="awaken" ?
      titans[state.arena]+" • Orange marker" : name+" defeated "+titans[state.arena]);
    sound(kind==="slain"?"chain":kind==="storm"?"ready":"fuse");
    return;
  }
  if (kind === "hit") {
    injuries.set(name, now);
    if (name === id) {
      wound = now;
      woundAngle = Math.atan2((sourceY ?? y) - y, (sourceX ?? x) - x);
    }
  }
  if (kind === "ko") {
    const impact=detail as Impact|undefined;
    const victim=state.ps.find(o=>o.id===sourceX);
    const killer=state.ps.find(o=>o.id===angle);
    if(victim && Math.hypot(x - cx, y - cy) < 860 && !el("still").checked){
      const dir=Math.sign(victim.v) || Math.sign(x-(killer?.x??x)) || 1;
      if(falls.length >= (reducedFX()?2:6)) falls.shift();
      falls.push(tumble({...victim,x,y},now,dir));
    }
    if (typeof angle === "number") victories.set(angle, now);
    if (sourceX === id) {
      deathBy = impact?title(impact)+(angle?" • "+z:""):z;
      if(impact && victim && el("killcam").checked && !el("still").checked){
        const credit=angle?"KO • "+z:impact.owner===id?"SELF KO":"ENVIRONMENT";
        finish(now,{...victim,x,y},impact,credit,true);
      }
      rival = angle ?? -1;
      lastKO = -Infinity;
    }
    feed.unshift({ text: z + (impact?.kind==="head"?"  ⌖  ":"  ✦  ") + name, end: now + 3150 });
    feed.length = Math.min(3, feed.length);
    if (angle === id) {
      chain = now - lastKO <= 3000 ? chain + 1 : 1;
      lastKO = now;
      streakText = chain > 1 ? (chain === 2 ? "DOUBLE KO" : chain + " × RAPID")
        : sourceX === rival ? "PAYBACK" : sourceY >= 2 ? sourceY + " × STREAK" : "KO";
      if (sourceX === rival) rival = -1;
      if(impact){
        if(impact.kind==="head" || impact.bounce || impact.kind==="chain") streakText=title(impact)+(chain>1?" ×"+chain:"");
        if(victim && el("killcam").checked && !el("still").checked)
          finish(now,{...victim,x,y},impact,"KO • "+victim.name,false);
        if(impact.kind==="head")sound("precision");
        const unlocked=creditWeapon(impact,id);
        if(unlocked)say(unlocked+" trim unlocked • "+guns[impact.g!]);
      }
      streakTime = now;
      sound(chain > 1 ? "chain" : "kill");
    }
  }
  if (kind === "overtime") {
    say("SUDDEN DEATH • Break the tie");
    sound("alarm");
    return;
  }
  if (kind === "repair") {
    if (me?.team === z) {
      say(name+" repaired home  +"+angle);
      sound("get");
    }
    fx.push({kind:"repair",x,y,t:now});
    return;
  }
  if (kind === "siege") {
    if (me?.team === z) {
      say("YOUR CORE IS UNDER ATTACK");
      sound("fuse");
    } else sound("confirm");
    return;
  }
  if (kind === "steal" || kind === "loose" || kind === "extract" || kind === "relocate") {
    const who = z === id ? "You" : name;
    say(kind === "steal" ? who + " took the core" :
      kind === "extract" ? who + " scored  +5" :
      kind === "loose" ? "Core dropped • steal it!" : "Core relocated");
    sound(kind === "extract" ? "chain" : "get");
    return;
  }
  if (kind === "claim" && z === id) {
    say("Rift secured   +1");
    sound("kill");
  }
  if (kind === "shift") {
    say("Rift moved  •  " + (state.arena>=2?region.bind(null,state.arena):state.arena ? sectorName : zone)(x, y));
    sound("ready");
  }
  if (kind === "hold") {
    const p = state.ps.find((p) => p.id === z);
    if (p)
      say(
        (p.id === id ? "You" : p.name) +
          (kind === "hold" ? "  +1 crown point" : "  ♛  marked"),
      );
  }
  if (kind === "dash" && name === id) sound("dash");

  if (kind === "gem" && name === id) {
    say("Rift gem • fuel restored");
    sound("get");
  }
  if (kind === "fail" && name === id) say("Wrong rune • lock reset");
  const nearby = Math.hypot(x - cx, y - cy) < 860;
  if (kind === "drop" && nearby) say(guns[z] + " incoming!");
  if (kind === "get" && name === id)
    say(
      guns[z] +
        (z >= 4 &&
        state.fields.some((b) => b.id < 0 && Math.hypot(b.x - x, b.y - y) < 90)
          ? " • RUN!"
          : " equipped"),
    );
  if (kind === "collapse" && nearby) say("CAVE-IN • GET OUT!");
  if (kind === "alarm" && nearby)
    say(z === 4 ? "☢ NUKE • MOVE!" : "WORLD EATER");
  if(nearby&&(kind==="dust"||kind==="boom")){
    scars.push([x,y,kind==="dust"?4:26]);if(scars.length>72)scars.shift();
  }
  if (kind === "pulse" && nearby) sound("boom", 80, (x - cx) / 740);
  if (kind === "fire") recoil.set(name, performance.now());
  if (kind === "boom" && nearby) {
    if (!reducedFX() && !el("still").checked) shock(x, y, z);
    kick = z > 100 ? 14 : 7;
    flash = z > 100 ? 0.38 : 0.14;
  }
  if (kind === "hit" && name === id) kick = 4;
  if (kind === "hit" && z === id && name !== id) {
    hitUntil = now + 150;
    if (now - lastConfirm > 75) {
      sound("confirm");
      lastConfirm = now;
    }
    const group = fx.find(f => f.kind === "hit" && f.z === id && f.name === name && now - f.t < 175);
    if (group) {
      group.angle += angle;
      if(detail==="head")group.head=true;
      Object.assign(group, { x, y, t: now });
      return;
    }
  }
  const range=Math.hypot(x-cx,y-cy);
  if (kind !== "dash" && range < 740)
    sound(kind,z,(x-cx)/700,range);
  if (!nearby && kind !== "ray") return;
  if (fx.length > 128) fx.shift();

  fx.push({ kind, x, y, z, name, angle, head:detail==="head", t: performance.now() });
}
function box(
  x: number,
  y: number,
  w: number,
  h: number,
  c: string | CanvasGradient,
  r = 4,
) {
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
function cut(fill: string | CanvasGradient, ...pts: number[]) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fill();
}
function lacquer(top: number, height: number, ...colors: string[]) {
  const g = ctx.createLinearGradient(0, top, 0, top + height);
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  return g;
}
const lengths = [41, 49, 40, 61, 54, 49];
function blaster(g: number, c: string, t: number, fire = 0) {
  const ink = "#0d0d24",
    steel = lacquer(-8, 16, "#fffffd", "#96b2d2", "#46517b", "#21203e"),
    gold = lacquer(-10, 20, "#fffcb7", "#ffc72f", "#ff7234", "#853333");
  const time = el("still").checked ? 0 : t;
  ctx.save();
  ctx.lineJoin = "round";
  function plate(fill: string | CanvasGradient, ...pts: number[]) {
    cut(fill, ...pts);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.65;
    ctx.stroke();
  }
  plate(ink, 4, -3, 23, -5, 22, 6, 14, 13, 6, 12);
  if (g === 0) {
    // Split enamel fins and a pulsing ion strip.
    box(19, -4, 22, 10, ink, 2);
    plate(steel, 5, -5, 12, -9, 28, -8, 34, -3, 26, 4, 6, 4);
    plate(gold, 14, 0, 35, -1, 32, 6, 17, 8);
    box(12, -6, 10, 3, "#102643");
    box(14, -6, 6, 2, c);
    for (let k = 0; k < 3; k++) box(25 + k * 4, -4, 2, 3, "#363349");
    box(36, -6, 5, 13, ink, 1);
    box(38, -3, 2, 6, "#75fff9");
  } else if (g === 1) {
    plate(ink, 3, -9, 13, -12, 38, -12, 48, -7, 48, 9, 29, 12, 4, 8);
    plate(gold, 7, -7, 14, -10, 36, -10, 43, -6, 41, 7, 14, 9, 7, 4);
    box(12, -4, 22, 8, "#602639", 3);
    for (let i = 0; i < 3; i++)
      cut(
        "#ffdd6c",
        14 + i * 6,
        2,
        17 + i * 6,
        -3,
        21 + i * 6,
        -3,
        18 + i * 6,
        2,
      );
    box(34, -11, 7, 21, steel, 2);
    box(42, -8, 7, 17, ink, 2);
    box(45, -6, 3, 13, "#ff6731", 1);
  } else if (g === 2) {
    for (const s of [-1, 1]) {
      const y = s * 5;
      plate(
        lacquer(y - 5, 10, "#fff4b2", "#ed413b", "#681846"),
        11,
        y - 3,
        38,
        y - 6,
        40,
        y + 4,
        14,
        y + 4,
      );
      box(35, y - 4, 4, 8, ink, 1);
      box(36, y - 2, 2, 4, "#ffcc78");
    }
    plate(steel, 5, -5, 11, -10, 19, -8, 23, 0, 17, 10, 6, 6);
    for (let k = 0; k < 3; k++)
      box(21 + k * 4 - fire * 3, -8, 2, 16, "#311638");
  } else if (g === 3) {
    box(13, -3, 47, 7, ink);
    for (const s of [-1, 1]) {
      plate(steel, 25, s, 40, s * 6, 61, s * 7, 55, s * 3);
      box(32, s * 2 - 1, 24, 2, "#6dfdff");
    }
    plate(steel, 4, -6, 17, -8, 34, -5, 25, 5, 8, 8);
    box(16, -10, 6, 7, ink);
    box(12, -13, 17, 7, ink, 2);
    box(13, -12, 9, 2, "#779ec4");
    box(24, -12, 5, 5, "#4aefff");
    for (let j = 0; j < 3; j++) box(14 + j * 4, -3, 2, 6, "#16306c");
    box(32 + ((time * 0.024) % 21), -2, 4, 4, "#fff");
  } else if (g === 4) {
    plate(gold, 3, -6, 16, -13, 43, -13, 54, -4, 54, 5, 39, 13, 12, 11);
    box(39, -11, 6, 22, ink, 1);
    box(46, -6, 5, 12, "#eeff64");
    ctx.save();
    ctx.translate(25, 0);
    ring(0, 0, 12, ink, 1, true);
    ctx.rotate(time * 0.002);
    for (let i = 0; i < 3; i++) {
      ctx.rotate((2 * Math.PI) / 3);
      cut("#ebff61", -6, -8, 0, -10, 6, -8, 2, -3, -2, -3);
    }
    ring(0, 0, 2, "#fff", 1, true);
    ctx.restore();
  } else {
    plate(steel, 4, -6, 17, -9, 30, 0, 16, 10, 6, 7);
    glow(ctx, 34, 0, 26, "#d352ffb0");
    for (let s of [-1, 1])
      plate(
        lacquer(-15, 30, "#ffdeff", "#9e5fff", "#562297"),
        15,
        0,
        22,
        s * 14,
        41,
        s * 17,
        49,
        s * 10,
        30,
        s * 10,
        22,
        0,
      );
    ctx.save();
    ctx.translate(35, 0);
    ring(0, 0, 9, "#110828", 1, true);
    ring(0, 0, 9, "#ff8aff", 2);
    ctx.rotate(time * 0.006);
    ctx.scale(1, 0.35);
    ring(0, 0, 14, "#fff", 2);
    ctx.restore();
  }
  ctx.restore();
  ring(10, -2, 2.6, ink, 1, true);
  ring(10, -2, 1.25, "#dfffff", 1, true);
  box(7, 2, 12, 10, ink, 4);
  box(9, 3, 8, 6, lacquer(2, 8, c, "#26389b"), 3);
}
function mantle(p: Pilot, t: number) {
  const reduced = el("still").checked || reducedFX();
  const clock = reduced ? 0 : t;
  ctx.save();
  if (p.buff && p.power === 2) {
    glow(ctx, 0, 0, 53, "#ffbb2259");
    for (let side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      for (let k = 0; k < 3; k++) {
        const y = -15 + k * 11,
          span = 36 + Math.sin(clock * 0.023 + k) * 6 - k * 4;
        cut("#ff6622ce", 12, y + 3, span + 6, y - 16, 24, y + 6, 15, y + 12);
        cut("#fff578", 13, y + 3, span, y - 12, 20, y + 6);
      }
      ctx.restore();
    }
  } else if (p.safe || p.buff) {
    const col = p.buff ? "#cf89ff" : "#65ecff";
    const bubble = ctx.createRadialGradient(0, 0, 12, 0, 0, 34);
    bubble.addColorStop(0, col + "04");
    bubble.addColorStop(0.86, col + "36");
    bubble.addColorStop(1, col + "ac");
    ctx.fillStyle = bubble;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, 7);
    ctx.fill();
    for (let j = 0; j < 12; j++) {
      ctx.rotate(Math.PI / 6);
      const bright = (j + Math.floor(clock / 85)) % 6 === 0;
      cut(bright ? "#ffffff" : col, -8, -32, 0, -36, 8, -32, 0, -33);
      if (p.buff)
        cut(bright ? "#fff" : col + "70", -6, -29, 0, -23, 6, -29, 0, -26);
    }
  }
  ctx.restore();
}
function riftBurst(u: number, which: number) {
  const col = which === 2 ? "#fff168" : which === 1 ? "#dc90ff" : "#54faff";
  ctx.save();
  ctx.rotate(0.25);
  glow(ctx, 0, 0, 62, col + "79");
  for (let i = 0; i < 10; i++) {
    ctx.rotate(Math.PI / 5);
    const r = 18 + u * (32 + (i % 3) * 11);
    cut(col, r, -2, r + 14, 0, r, 2, r - 8, 0);
  }
  ctx.scale(0.36, 1);
  for (let j = 0; j < 3; j++) {
    ctx.rotate(0.14);
    const r = 45 * (1 - u * 0.6) + j * 7;
    ring(0, 0, r, j === 1 ? "#ffffff" : col, 3);
  }
  ctx.restore();
}
const landings = new Map<number, number>();
const lastVy = new Map<number, number>();

function helmet(p:Pilot,t:number,metal:CanvasGradient,flashHit:boolean,motion:boolean,bob:number,
  flinch:number,hurt:number,won:boolean,shooting:boolean,sway=0){
  const ink="#12142e";
  if (p.helm === 1) {
    ctx.lineWidth=3;
    ctx.strokeStyle="#ffeb84";
    ctx.beginPath();ctx.ellipse(0,-32+bob,17,4,0,0,Math.PI*2);ctx.stroke();
    for (const k of [-1,1]) {
      ctx.save(); ctx.scale(k,1);
      cut(ink,12,-12,32,-29,27,-8,16,0);
      cut("#fffbc3",16,-12,29,-24,24,-10,16,-5);
      ctx.restore();
    }
  } else if (p.helm===2) {
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      cut(ink,3,-17,23,-37,20,-12,10,-6);
      cut("#ff4c59",7,-19,20,-32,16,-15);
      cut("#ffe095",15,-26,20,-32,18,-25);
      ctx.restore();
    }
  } else if (p.helm===3) {
    cut(ink,-19,-16,-21,-34,-8,-27,0,-39,9,-27,21,-34,18,-16);
    cut("#ffc038",-15,-20,-17,-30,-6,-24,0,-35,7,-24,17,-30,15,-20);
  } else if (p.power === 2) {
    // Swept fins lean back under thrust.
    const tilt = p.jet ? 6 : 0;
    for (let k = 0; k < 3; k++) {
      const x = k * 10 - 7,
        y = -30 - k * 2;
      cut(ink, x - 7, -16, x - 16 - tilt, y, x - 3, y + 3, x + 11, -16);
      cut(
        k === 1 ? "#ffef85" : "#ff812d",
        x - 6,
        -19,
        x - 12 - tilt,
        y + 3,
        x - 2,
        y + 6,
        x + 6,
        -18,
      );
    }
  } else
    for (const k of [-1, 1]) {
      ctx.save();
      ctx.scale(k, 1);
      if (p.power === 1) {
        cut(ink, 4, -18, 6, -31, 16, -29, 25, -20, 20, -6);
        cut("#a78dff", 7, -21, 9, -28, 14, -27, 21, -19, 18, -13);
        cut("#fff5ff", 8, -26, 11, -28, 18, -23, 14, -23);
      } else {
        ctx.translate(12, -17);
        ctx.rotate(
          motion
            ? Math.min(0.42, Math.abs(p.w) * 0.014 + flinch * 0.25) -
                bob * 0.045
            : 0,
        );
        cut(ink, -7, -4, 7, -17, 10, 7);
        cut("#ffbd23", -1, -4, 5, -11, 7, 2);
      }
      ctx.restore();
    }
  box(-22, -26, 45, 33, ink, 16);
  box(-20, -24, 41, 29, flashHit ? "white" : metal, 14);
  box(-13, -22, 14, 3, "#ffffffa8");
  box(-14, -18, 36, 21, ink, 10);
  box(-12, -16, 32, 16, lacquer(-16, 16, "#2459ac", "#111331", "#070d2d"), 9);
  cut("#67bfff4d", -10, -12, -5, -16, 2, -16, -5, -6);
  const eye = p.h < 30 ? "#ff805e" : p.buff ? "#fff381" : "#cfffff";
  if (p.helm===3) cut("#fffdd5",0,-30,4,-25,0,-20,-4,-25);
  if (p.helm===2) cut("#ff465b",-10,-20,5,-16,20,-20,6,-12);
  const blink = (t + p.id * 391) % 3400 < 90;
  for (const k of [-1, 1]) {
    ctx.save();
    ctx.translate(
      5 + k * 8 + Math.abs(Math.cos(p.a)) * 1.2 + sway*2,
      -7 + Math.sin(p.a) * 2,
    );
    if (hurt < 160) {
      cut(eye, -5 * k, -4, 4 * k, 0, -5 * k, 4, -2 * k, 0);
    } else if (won) {
      cut(eye, -5, 2, -1, -4, 1, -4, 5, 2, 1, 0, -1, 0);
    } else {
      ctx.rotate(-k * (shooting ? 0.52 : p.h < 30 ? -0.25 : 0.22));
      const h = blink ? 1 : shooting ? 3 : p.jet ? 7 : 5;
      box(-5, -h / 2, 10, h, eye, 3);
      if (!blink) box(-4, -h / 2, 8, 1, "#fff");
    }
    ctx.restore();
  }
  if (p.power === 1) {
    ring(-17, -6, 8, ink, 1, true);
    ring(-17, -6, 5, "#c9a4ff", 2);
    cut("#fff", -20, -6, -17, -10, -14, -6, -17, -2);
  } else {
    ring(-17, -6, 6, ink, 1, true);
    ring(-17, -6, 4, "#ff9926", 1, true);
    box(-19, -9, 3, 4, "#ffe3a7");
  }
}

function drawFalls(t:number){
  if(el("still").checked) falls.length=0;
  for(let i=falls.length-1;i>=0;i--){
    const body=falls[i],age=t-body.t;
    if(age>=1700){falls.splice(i,1);continue}
    drawBody(body,t);
  }
}
function drawBody(body:Fall,t:number){
    const age=t-body.t;
    stepFall(body,t,(x,y)=>land.solid(x,y));
    const {p,joints}=body;
    const [head,hip,,,,,gun]=joints;
    const color=banners[p.team]||colors[p.c],ink="#12142e";
    ctx.save();
    ctx.globalAlpha=Math.min(1,(1700-age)/400);
    ctx.lineCap="round";
    for(let k=2;k<6;k++){
      const end=joints[k];
      ctx.beginPath();ctx.moveTo(hip.x,hip.y);ctx.lineTo(end.x,end.y);
      ctx.strokeStyle=ink;ctx.lineWidth=11;ctx.stroke();
      ctx.strokeStyle=k<4?color:"#606996";ctx.lineWidth=6;ctx.stroke();
      ring(end.x,end.y,5,ink,1,true);
    }
    ring(hip.x,hip.y,12,ink,1,true);
    ring(hip.x,hip.y,9,color,1,true);
    ctx.save();
    ctx.translate(head.x,head.y);
    ctx.rotate(Math.atan2(head.x-hip.x,hip.y-head.y));
    ctx.scale(Math.cos(p.a)<0?-1:1,1);
    ctx.translate(0,10);
    helmet(p,t,lacquer(-27,34,"#fff",color,color,"#182959"),false,true,0,0,0,false,false);
    ctx.restore();
    ctx.translate(gun.x,gun.y);
    ctx.rotate(body.spin);
    ctx.translate(-lengths[p.g]/2,0);
    blaster(p.g,color,t);
    ctx.restore();
}

function pilot(p: Pilot, t: number, cinema=false) {
  if (!cinema && (
    Math.abs(p.x - cx) > innerWidth / scale / 2 + 85 ||
    Math.abs(p.y - cy) > innerHeight / scale / 2 + 100
  )) {
    return;
  }

  const c = banners[p.team] || colors[p.c],
    d = Math.cos(p.a) < 0 ? -1 : 1,
    ink = "#12142e";
  ctx.save();
  ctx.translate(p.x, p.y);
  let floor = 21;
  while (floor < 145 && !land.solid(p.x, p.y + floor)) floor += 4;
  if (floor < 145) {
    ctx.save();
    ctx.globalAlpha = 1 - (floor - 21) / 124;
    ctx.beginPath();
    const contact=1-(floor-21)/124;
    ctx.ellipse(Math.max(-14,Math.min(14,p.v*-.45)), floor, 11+contact*10+Math.max(0,1-(t-(landings.get(p.id)??-500))/160)*5, 2+3*contact, 0, 0, 2 * Math.PI);
    ctx.fillStyle = "#10112caa";
    ctx.fill();
    ctx.restore();
  }
  if(!cinema){
  ctx.save();
  ctx.translate(0,p.helm || p.power===2 ? -14 : -7);
  if (state.crown === p.id) {
    ctx.save();
    ctx.shadowColor = "#ff8f00";
    ctx.shadowBlur = 10;
    cut(
      "#ffe14c",
      -14,
      -59,
      -18,
      -74,
      -8,
      -67,
      0,
      -80,
      8,
      -67,
      18,
      -74,
      14,
      -59,
    );
    ctx.restore();
  }
  box(-39, -52, 78, 19, p.id === id ? "#124465" : ink + "e6", 9);
  label((p.team >= 0 ? sides(state.mode)[p.team][0]+" " : "") + p.name.slice(0, p.team>=0?8:10), 0, -39, 11);
  box(-26, -34, 0.52 * Math.min(100,p.h), 3, c);
  ctx.restore();
  }
  if (!el("still").checked && (p.dashTime || (p.buff && p.power === 2))) {
    ctx.save();
    ctx.rotate(Math.atan2(p.w, p.v));
    ctx.globalCompositeOperation = "lighter";
    for (let k = 0; k < 7; k++)
      box(
        -Math.hypot(p.v, p.w) * 2 - 20,
        Math.sin(k * 8) * 15,
        Math.hypot(p.v, p.w) * 2 + 15,
        2,
        "#3affff88",
      );
    ctx.restore();
  }
  if (p.safe || p.buff) mantle(p, t);
  if (!cinema && (lastVy.get(p.id) || 0) > 7 && p.w === 0 && land.solid(p.x, p.y + 24)) {
    landings.set(p.id, t);
    if (p.id === id) sound("land", lastVy.get(p.id));
    if (!el("still").checked && fx.length < 110)
      fx.push({ kind: "land", x: p.x, y: p.y + 21, t });
  }
  if(!cinema) lastVy.set(p.id, p.w);
  const squash = el("still").checked
    ? 0
    : Math.max(0, 1 - (t - (landings.get(p.id) ?? -500)) / 160) * 0.18;
  const stretch = el("still").checked ? 0 : Math.min(0.09, Math.max(0, -p.w - 6) * 0.007);
  const compression = squash - stretch;
  ctx.translate(0, 20 * compression);
  ctx.scale(d * (1 + compression), 1 - compression);
  ctx.rotate(Math.max(-0.17, Math.min(0.17, p.v * d * 0.009)));
  const grounded = floor < 26 && p.w>=0;
  const pace = Math.sign(p.v*d || 1)*(t*.019+p.id*1.8);
  const tuck=Math.max(0,Math.min(1,-p.w/15));
  const stride = el("still").checked ? 0 : Math.min(1, Math.abs(p.v) / 10);
  for (const side of [-1, 1]) {
    const gait = side * Math.sin(pace) * stride;
    ctx.save();
    ctx.translate(side * 6, 9);
    ctx.rotate(
      grounded
        ? gait * 0.68
        : Math.max(-0.9, Math.min(0.9, p.v * d * 0.044 + side * (0.26+tuck*.42))),
    );
    box(-5, -3, 10, 13, ink, 4);
    box(-3, 0, 6, 8, side < 0 ? "#4c4b76" : "#7b83a9", 3);
    ctx.translate(
      0,
      grounded ? 7 - Math.max(0, side * Math.cos(pace)) * stride * 5 : 7-tuck*3,
    );
    ctx.rotate(grounded ? -gait * 0.42 : .25+tuck*.42);
    box(-6, -3, 15, 9, ink, 4);
    box(-4, -2, 10, 4, side < 0 ? "#525d85" : c, 3);
    box(-3, 4, 10, 1, "#a8cbdf");
    ctx.restore();
  }
  if (p.jet) {
    ctx.save();
    ctx.translate(-15, 14);
    ctx.rotate(Math.atan(p.v * d * 0.055));
    const length = 34 + Math.sin(t * 0.045) * 7;
    const aura = ctx.createRadialGradient(0, 10, 0, 0, 10, 38);
    const [, , base, hot] = trails[p.id === id ? trail : p.skinTrail] || trails[0];
    aura.addColorStop(0, hot + "d9");
    aura.addColorStop(1, "#008aff00");
    ctx.fillStyle = aura;
    ctx.fillRect(-38, -28, 76, 76);
    for (const k of [1, 0.6, 0.35]) {
      ctx.fillStyle = k === 1 ? base : k > 0.4 ? hot : "#ffffff";
      ctx.beginPath();
      ctx.moveTo(-8 * k, 0);
      ctx.quadraticCurveTo(-7 * k, 16, Math.sin(t * 0.015) * 3, length * k);
      ctx.quadraticCurveTo(9 * k, 14, 8 * k, 0);
      ctx.fill();
    }
    for (let i = 0; i < 7; i++) {
      const v = (t / 330 + i * 0.143) % 1;
      ctx.globalAlpha = 1 - v;
      box(Math.sin(i * 9) * v * 15, 10 + v * 54, 2, 7, hot);
    }
    ctx.restore();
  }
  const motion = !el("still").checked;
  const age=t-(recoil.get(p.id)??-9999);
  const {breath,glance,pump}=poseCycle(p,t,grounded,age,motion);
  const sway=glance*(p.power===1?-1:1);
  ctx.translate(sway*1.8,-breath*.65);
  const flashHit = t - (injuries.get(p.id) ?? -999) < 90 && !el("dim").checked;
  const metal = lacquer(-27, 34, "#f0ffff", c, c, "#182959");
  box(-23, -8, 14, 23, ink, 6);
  box(-21, -5, 10, 16, lacquer(-5, 16, "#ffdf6a", "#ff8829", "#ae2334"), 4);
  box(-21, 6, 10, 3, "#ffeec0", 1);
  ctx.save();
  ctx.translate(0,14);
  ctx.scale(1+breath*.035,1+breath*.048);
  ctx.translate(0,-14);
  box(-14, -5, 27, 22, ink, 9);
  box(-11, -2, 21, 16, lacquer(0, 15, "#fff", "#94a8d7", "#263069"), 6);
  cut("#26244e", -9, 3, -5, 1, 10, 10, 6, 14);
  box(-4, 7, 8, 6, c, 1);
  ctx.restore();
  const wave = el("still").checked ? 0 : t * 0.018;
  function ribbon(k: number) {
    const q = k / 8;
    return [
      -8 - q * (31 + Math.abs(p.v) * 0.56),
      4 + q * (Math.sin(wave - 5 * q) * 6 - p.w * 0.63 - 4),
    ];
  }
  for (let k = 7; k >= 0; k--) {
    const [x, y] = ribbon(k),
      [u, v] = ribbon(k + 1);
    cut("#bc2a31", x + 1, y - 4, u, v - 4, u, v + 5, x + 1, y + 5);
    cut(
      k > 5 ? "#ffcd53" : "#ff8727",
      x + 1,
      y - 3,
      u,
      v - 3,
      u,
      v + 1,
      x + 1,
      y + 1,
    );
  }
  box(-14, 1, 28, 8, "#ff6a24", 4);
  ctx.save();
  const hurt = t - (injuries.get(p.id) ?? -999);
  const won = t - (victories.get(p.id) ?? -999) < 900;
  const shooting = t - (recoil.get(p.id) ?? -999) < 205;
  const bob = motion ? -breath*.74 + (grounded ? Math.cos(pace*2)*stride : Math.sin(t*.007)*.75) : 0;
  ctx.rotate(sway*.19-pump*.09);
  const flinch = motion ? Math.max(0, 1 - hurt / 180) : 0;
  ctx.translate(-flinch * 3, bob + flinch * 2);
  ctx.rotate(-flinch * 0.24);
  ctx.rotate(Math.sin(p.a) * 0.16);
  helmet(p,t,metal,flashHit,motion,bob,flinch,hurt,won,shooting,sway);
  ctx.restore();
  const fire = Math.min(1,Math.max(0,1-age/125));
  const force = motion ? fire * [0.32, 0.95, 0.83, 0.6, 1, 0.55][p.g] : 0;
  const aim=(d===1?p.a:Math.PI-p.a)-force*.21+breath*.022+glance*.16
    +pump*(p.g===1?-.21:p.g===2?.33:-.38);
  const gripY=5-breath*.35+glance*2;
  function arm(x:number,y:number,reach:number,offset:number,near:boolean){
    const dx=reach-force*8;
    const u=4+Math.cos(aim)*dx-Math.sin(aim)*offset;
    const v=gripY+Math.sin(aim)*dx+Math.cos(aim)*offset;
    const joint=elbow(x,y,u,v);
    ctx.lineJoin=ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(joint.x,joint.y);ctx.lineTo(u,v);
    ctx.strokeStyle=ink;ctx.lineWidth=10;ctx.stroke();
    ctx.strokeStyle=near?c:"#67749c";ctx.lineWidth=6;ctx.stroke();
    ring(joint.x,joint.y,3,"#344573",1,true);
    ring(u,v,5,ink,1,true);
    ring(u,v,3,near?"#c5ecff":c,1,true);
  }
  const slide=p.g===1?10*pump:0;
  const mag=p.g===2?pump*10:0;
  if (!mag) arm(8,6,22-slide,6,false);
  ctx.save();
  ctx.translate(4,gripY);
  ctx.rotate(aim);
  ctx.translate(-force*8,0);
  if (fire && !el("dim").checked) {
    ctx.save();
    ctx.translate(lengths[p.g], 0);
    ctx.scale(fire, fire);
    ctx.globalCompositeOperation = "lighter";
    cut("#ff9f26", 0, -5, 14, -15, 11, -6, 35, -2, 12, 4, 19, 13, 0, 5);
    cut("#fff2b0", 0, -4, 23, 0, 0, 5);
    ctx.restore();
  }
  blaster(p.g, c, t, fire);
  if(p.id===id && trim(p.g)){
    box(11,-5,15,3,trim(p.g),1);
    box(lengths[p.g]-6,-5,3,10,trim(p.g),1);
  }
  if(p.g===1){
    box(17-slide,4,14,7,ink,2);
    for(let k=0;k<3;k++) box(19+k*4-slide,5,2,4,"#ffa837");
  } else if(p.g===2 && mag){
    box(9,5+mag,9,10,ink,2);
    box(10,7+mag,7,3,"#9effee");
  } else if(p.g===3 && pump){
    box(15,0,24*pump,3,"#fff6b4");
  }
  ctx.restore();
  if (mag) arm(8,6,13,12+mag,false);
  arm(-8,6,8,6,true);
  ctx.restore();
}
let lastFrame = 0;
function frame(t: number) {
  requestAnimationFrame(frame);
  if (!me || !menu.hidden || (prefs.open && local)) return;
  if (!sampled) sampled = t;
  frames++;
  if (t-sampled >= 1000) {
    fps = Math.round(frames*1000/(t-sampled));
    if(t-sampled<1500) quality.sample(fps,el("adaptive").checked);
    canvas.dataset.quality=String(quality.level);
    sampled = t;
    frames = 0;
  }
  if (marker && marker.until <= state.t) marker = undefined;
  const w = innerWidth,
    h = innerHeight;
  const ratio=quality.level===2 && w>=900 ? .8 : 1;
  const rw=Math.round(w*ratio),rh=Math.round(h*ratio);
  if (canvas.width !== rw || canvas.height !== rh) {
    canvas.width = rw;
    canvas.height = rh;
  }
  scale = Math.max(
    w / 1840,
    h / 1000,
    Math.min(w / 1160, h / 650) * [1.22, 1, 0.82][choice("zoom")],
  );
  if(observing){
    scale=galleryScale();
    if(w/scale>2050||h/scale>1280){
      ctx.setTransform(rw/w,0,0,rh/h,0,0);overview(w,h,t);
      fx=fx.filter(f=>t-f.t<760);
      return;
    }
  }
  if(!observing&&(me.dead || reviewing) && el("killcam").checked && !el("still").checked){
    ctx.setTransform(rw/w,0,0,rh/h,0,0);
    if(replay(ctx,t,w,h,reducedFX(),el("dim").checked,(x,y,z)=>{
      (state.arena>=2?skies[state.arena-2]:state.arena?orbit:backdrop)(ctx,x,y,w,h,t,reducedFX());
      ctx.translate(w/2,h/2);ctx.scale(z,z);ctx.translate(-x,-y);
      if(state.arena<2)drawDistrict(ctx,state.arena,x,y,w/z,h/z,t);
      terrain(ctx,land,x,y,w/z,h/z,t);
    },p=>pilot(p,t,true),drawBody)){
      lastFrame=t;
      return;
    }
  }
  if(reviewing){reviewing=false;menu.hidden=false;return}
  const u = Math.min(1, Math.max(0, (t - stepAt) / 50));
  const watching=state.mode===Mode.LastStanding&&me.dead?state.ps.find(p=>p.online&&!p.dead):null;
  const pose = watching?{...watching}:
    localPrev && dist(me, localPrev) < 110
      ? {
          ...me,
          x: localPrev.x + (me.x - localPrev.x) * u,
          y: localPrev.y + (me.y - localPrev.y) * u,
        }
      : { ...me };
  if (!local) {
    const weight = remaining(t);
    pose.x += correctionX * weight;
    pose.y += correctionY * weight;
  }
  if (!touch)
    pose.a = Math.atan2(
      (my - h / 2) / scale + cy - pose.y,
      (mx - w / 2) / scale + cx - pose.x,
    );
  const follow = (v: number, len: number, size: number) =>
    Math.max(
      size / 2 -
        (len === H
          ? Math.max(0, Math.min(169, 190 - pose.y * scale)) / scale
          : 0),
      Math.min(len - size / 2, v),
    );
  const smoothing = el("still").checked
    ? 1
    : 1 - Math.exp(-Math.min(55, t - lastFrame) / 78);
  const dt = Math.min(0.05, Math.max(0, (t - lastFrame) / 1000));
  lastFrame = t;
  const lookX = follow(pose.x + pose.v * 3, W, w / scale),
    lookY = follow(pose.y + pose.w * 1.4, H, h / scale);
  cx = follow(
    Math.abs(lookX - cx) > 420 ? lookX : cx + (lookX - cx) * smoothing,
    W,
    w / scale,
  );
  cy = follow(
    Math.abs(lookY - cy) > 300 ? lookY : cy + (lookY - cy) * smoothing,
    H,
    h / scale,
  );
  // Keep the pilot outside the top HUD even at maximum thrust.
  cy = Math.min(cy, pose.y + (h / 2 - Math.min(166, h * 0.4)) / scale);
  if(observing){cx=viewX;cy=viewY}
  ctx.setTransform(rw/w,0,0,rh/h,0,0);
  (state.arena>=2?skies[state.arena-2]:state.arena ? orbit : backdrop)(
    ctx,
    cx,
    cy,
    w,
    h,
    el("still").checked ? 0 : t,
    reducedFX(),
  );
  kick *= 0.86;
  flash *= 0.84;
  const jitter = el("still").checked || !el("shake").checked ? 0 : kick;
  ctx.translate(w / 2 + jitter * Math.sin(t), h / 2 + jitter * Math.cos(t));
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
  if (cy < h / scale / 2) {
    const edge = ctx.createLinearGradient(0, -170 / scale, 0, 36 / scale);
    edge.addColorStop(0, "#1b1d4d00");
    edge.addColorStop(0.8, "#16224955");
    edge.addColorStop(1, "#16224900");
    ctx.fillStyle = edge;
    ctx.fillRect(cx - w / scale / 2, -170 / scale, w / scale, 206 / scale);
    ctx.save();
    ctx.strokeStyle = "#a9faff85";
    ctx.lineWidth = 2;
    ctx.setLineDash([22, 15]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.stroke();
    ctx.restore();
  }
  if(state.arena<2&&!reducedFX()) wildlife(ctx,cx,cy,w/scale,h/scale,el("still").checked?0:t,state.arena,state.storm);
  if(state.arena<2)drawDistrict(ctx,state.arena,cx,cy,w/scale,h/scale,el("still").checked?0:t);
  terrain(ctx, land, cx, cy, w / scale, h / scale, el("still").checked ? 0 : t);
  if (!reducedFX()) {
    const depth = Math.max(0, Math.min(1, (cy - 1450) / 400));
    ctx.save();
    if (depth) {
      ctx.fillStyle = "rgba(8,7,39," + depth * 0.28 + ")";
      ctx.fillRect(
        cx - w / scale / 2,
        cy - h / scale / 2,
        w / scale,
        h / scale,
      );
      lamp(ctx, land, pose);
    }
    ctx.globalCompositeOperation = "lighter";
    for (const p of state.ps)
      if (p.online && !p.dead && !concealed(p) && p.jet && Math.abs(p.x-cx)<w/scale/2+90 && Math.abs(p.y-cy)<h/scale/2+90)
        glow(ctx, p.x, p.y + 25, 86, "#3cc6ff65");
    for (const s of state.shots)
      if (s.g && Math.abs(s.x-cx)<w/scale/2+100 && Math.abs(s.y-cy)<h/scale/2+100)
        glow(ctx, s.x, s.y, 95, tint[s.g] + "50");
    if(!el("dim").checked) for(const p of state.ps){
      const heat=1-(t-(recoil.get(p.id)??-500))/115;
      if(heat<=0 || p.dead || !p.online || Math.abs(p.x-cx)>w/scale/2+120 || Math.abs(p.y-cy)>h/scale/2+120) continue;
      ctx.globalAlpha=Math.min(1,heat);
      glow(ctx,p.x+Math.cos(p.a)*40,p.y+Math.sin(p.a)*40,74+p.g*9,"#ffb44276");
    }
    ctx.globalAlpha=1;
    if (!el("dim").checked)
      for (const f of fx)
        if (f.kind === "boom") {
          const fade = 1 - (t - f.t) / 600;
          if (fade > 0) {
            ctx.globalAlpha = Math.min(1, fade * fade);
            glow(
              ctx,
              f.x,
              f.y,
              f.z * 2.1,
              f.z === 142 ? "#9654ffc0" : "#ff833390",
            );
          }
        }
    ctx.restore();
    if (!el("still").checked) fragments(ctx, land, dt);
    else resetChips();
  } else resetChips();
  if (!el("still").checked && !reducedFX())
    weather(ctx, land, state.ps, cx, cy, w / scale, h / scale, t, dt);
  else clearWeather();
  hazards(el("still").checked ? 0 : t, w / scale, h / scale);
  if (state.arena===1)
    discharges(
      ctx,
      cx,
      cy,
      w / scale,
      h / scale,
      el("still").checked ? 0 : t,
      state.t,
    );
  landmarks(t);
  if(hunt&&!state.titan&&!state.mana){
    const b=beacon(state.t,state.arena);
    ring(b.x,b.y,190,"#ffda4822",1,true);ring(b.x,b.y,190,"#ffd84a");
    label("HOLD THE RIFT",b.x,b.y,16);
  }
  for(const [x,y,r] of scars)if(Math.abs(x-cx)<w/scale&&Math.abs(y-cy)<h/scale){
    ctx.fillStyle="#2111227a";ctx.beginPath();ctx.ellipse(x,y,r,r*.54,x,0,7);ctx.fill();
  }
  if(state.living&&state.t%960>=660){
    const depth=waterline(state.t);
    if(state.arena!==2&&cy+h/scale>depth){
      ctx.fillStyle="#109dcc52";ctx.fillRect(cx-w/scale,depth,w*2/scale,4608-depth);
      ctx.fillStyle="#93ffffaf";ctx.fillRect(cx-w/scale,depth,w*2/scale,4);
    }
    const x=riftColumn(state.t);
    ctx.fillStyle="#bb63ff25";ctx.fillRect(x-390,0,780,4608);
    if(Math.abs(cx-x)<1200)for(let j=0;j<24;j++){
      const y=(j*200-state.t*5%200)+200;
      const u=x-340+(j*137)%680;
      cut("#deb7ff99",u-16,y+8,u,y-5,u+16,y+8,u,y+1);
    }
  }
  field(ctx,state.arena,state.mode,state.t,state.flags||[],cx,w/scale);
  gearArt(ctx,state.arena,state.broken,state.hazards||[],state.t,el("still").checked?0:t,cx,cy,w/scale,h/scale,reducedFX(),o=>{
    const owner=state.ps.find(p=>p.id===o.id);
    if(!owner)return;
    ctx.save();ctx.globalAlpha=owner.id===id?.5:.94;
    pilot({...owner,x:o.x,y:o.y,v:o.arg*7,buff:0,safe:0},t,true);
    ctx.restore();
  });
  if(state.titan) {
    const b=state.titan, old=previous.titan;
    const k=old && dist(old,b)<100 ? Math.max(0,Math.min(1,(t-last)/50)) : 1;
    if(b.corrupted)corrupted(ctx,b,el("still").checked?0:t);else titanArt(ctx,old && k<1 ? {...b,x:old.x+(b.x-old.x)*k,y:old.y+(b.y-old.y)*k}:b,
      state.arena,el("still").checked?0:t,state.t,reducedFX());
  }
  if (marker) {
    ctx.save();
    ctx.translate(marker.x,marker.y);
    const pulse = el("still").checked ? 0 : Math.sin(t/160)*4;
    glow(ctx,0,0,53,"#ffe94788");
    ring(0,0,19+pulse,"#ffdf49",3);
    cut("#ffdf49",0,-5,-14,-34,14,-34);
    box(-51,-60,102,21,"#151229ef");
    label(teams(state.mode) ? "RALLY" : "WAYPOINT",0,-45,12);
    ctx.restore();
  }
  if (state.core) heistWorld(t);
  if (state.mode === Mode.Siege) fortress(el("still").checked ? 0 : t);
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
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(-0.39);
      ctx.scale(1, 0.26);
      ctx.globalCompositeOperation = "lighter";
      for (let k = 0; k < 16; k++) {
        ctx.strokeStyle = k % 3 ? "#9950ff" : "#ffbc7a";
        ctx.lineWidth = 2 + (k % 5);
        ctx.beginPath();
        ctx.arc(0, 0, 55 + k * 5, k + t * 0.007, k + t * 0.007 + 1.7);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ring(b.x, b.y, (r * b.left) / (b.id < 0 ? 60 : 32), "#fff3a0");
      box(b.x - 54, b.y - 18, 108, 36, "#b50a38", 13);
      label(
        (b.id < 0 ? "RUN " : "☢ ") + (b.left / 20).toFixed(1),
        b.x,
        b.y + 6,
        20,
      );
    }
  }
  for (const d of state.drops) {
    if (
      Math.abs(d.x - cx) > w / scale / 2 + 60 ||
      Math.abs(d.y - cy) > h / scale / 2 + 140
    )
      continue;
    if (d.g >= 4 && d.g < 6 && me && !land.visible(me, d)) continue;
    if (d.g === 6) {
      if (!d.wait) gem(d.x, d.y + Math.sin(t / 220) * 6);
      continue;
    }
    if (d.wait > 59 || (d.wait && d.g < 4)) continue;
    const col = tint[d.g],
      dy = d.y + Math.sin(t / 270) * 4 - d.wait * 1.6;
    ctx.save();
    ctx.translate(d.x, dy);
    if (d.wait) {
      ring(0, d.wait * 1.6, 23, col);
      ctx.globalAlpha = 0.7;
    }
    glow(ctx, 0, 0, 42, col + "96");
    box(-28, 12, 56, 5, "#16152d", 2);
    box(-23, 12, 46, 2, col);
    ctx.save();
    ctx.translate(-(lengths[d.g] + 4) * 0.42, 0);
    ctx.scale(0.84, 0.84);
    blaster(d.g, col, t);
    ctx.restore();
    box(-49, -37, 98, 19, "#141531ec", 9);
    label(guns[d.g], 0, -24, 11);
    ctx.restore();
  }
  const interval=local?50:cadence.window;
  const blend = Math.max(0, Math.min(1, (t - last) / interval));
  // Conceal a short missing packet only. Never feed projected positions into gameplay.
  const coast=local?0:Math.min(.5,Math.max(0,(t-last-interval)/50));
  function interp<T extends { x: number; y: number }>(p: T, old?: T) {
    return !old || Math.hypot(old.x - p.x, old.y - p.y) > 185
      ? p
      : {
          ...p,
          x: old.x + (p.x - old.x) * blend,
          y: old.y + (p.y - old.y) * blend,
        };
  }
  drawnPilots.clear();
  drawnShots.clear();
  drawFalls(t);
  if(state.mana){
    const m=state.mana;
    ring(m.x,m.y,82,"#eb4eff4f",1,true);ring(m.x,m.y,82,"#ff87ff");
    cut("#ce42ff",m.x,m.y-39,m.x+22,m.y,m.x,m.y+38,m.x-22,m.y);
    cut("#fff",m.x,m.y-30,m.x+11,m.y,m.x,m.y+23,m.x-5,m.y);
    label(m.owner?"ABSORBING "+Math.floor((state.t-m.since)*1.25)+"%":"STAND HERE • 4s",m.x,m.y-88,13);
  }
  for(const f of fx)if(f.kind==="fang"&&t-f.t<190){
    ctx.save();ctx.globalAlpha=Math.max(0,1-(t-f.t)/190);
    ctx.strokeStyle=hues[f.z];ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(f.x-(Math.cos(state.ps.find(p=>p.id===f.owner)?.a||0)<0?-1:1)*41,f.y-22);
    ctx.quadraticCurveTo((f.x+f.name)/2,(f.y+f.angle)/2-56,f.name,f.angle);ctx.stroke();
    ring(f.name,f.angle,6+(t-f.t)*.1,"#fff");ctx.restore();
  }
  for (const p of state.ps) {
    if (p.dead || !p.online || concealed(p)) continue;
    const visible = p.id === id ? pose :
      interp(p, previous.ps.find((o) => o.id === p.id && !o.dead));
    if(coast && p.id!==id && visible!==p && !p.dashTime){
      const x=p.x+coast*p.v,y=p.y+coast*p.w;
      if(land.clear(x,y)){visible.x=x;visible.y=y}
    }
    if (!local) drawnPilots.set(p.id, visible);
    if(hidden(p))ctx.globalAlpha=.45;
    if(p.ritual)label("RITUAL • "+Math.ceil((p.ritual-state.t)/20),visible.x,visible.y-64,13);
    if(state.living&&!(p.fusion>state.t&&p.id>p.pair)&&Math.abs(visible.x-cx)<w/scale/2+125&&Math.abs(visible.y-cy)<h/scale/2+125){
      familiar(ctx,visible,el("still").checked?0:t,state.t);
      if(me.rivalId===p.id&&me.losses>=3)label("NEMESIS",visible.x,visible.y-60,13);
    }
    pilot(visible, t);
    ctx.globalAlpha=1;
  }
  for(let i=traces.length-1;i>=0;i--){
    const q=traces[i],age=t-q.start;
    const d=q.g===3?q.end:Math.min(q.end,30+speeds[q.g]*Math.max(0,age)/50);
    if(age>250||q.n<=(state.ps.find(p=>p.id===id)?.ack??0)){traces.splice(i,1);continue}
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);
    ctx.globalAlpha=Math.max(0,1-Math.max(0,age-120)/130);
    const len=q.g===3?d:Math.min(59,d);
    ctx.fillStyle=tint[q.g];ctx.fillRect(d-len,-2,len,4);
    ctx.fillStyle="#fff";ctx.fillRect(d-len,-1,len,2);ctx.restore();
  }
  for (const shot of state.shots) {
    if (
      Math.abs(shot.x - cx) > w / scale / 2 + 250 ||
      Math.abs(shot.y - cy) > h / scale / 2 + 250
    )
      continue;
    const s = interp(
      shot,
      previous.shots.find((o) => o.uid === shot.uid),
    );
    if (!local) drawnShots.set(s.uid, s);
    ctx.save();
    const shift=handoff.get(s.uid);
    const weight=shift?Math.max(0,1-(t-shift.t)/140):0;
    ctx.translate(s.x+(shift?.x??0)*weight,s.y+(shift?.y??0)*weight);
    ctx.rotate(Math.atan2(s.w, s.v));
    const trail = ctx.createLinearGradient(-56, 0, 0, 0);
    trail.addColorStop(0, "#ff924800");
    trail.addColorStop(0.72, tint[s.g]);
    trail.addColorStop(1, "white");
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(-60, 0);
    ctx.lineTo(1, -3);
    ctx.lineTo(1, 3);
    ctx.fill();
    if (s.g && s.g !== 2 && !reducedFX()) {
      for (let i = 0; i < 8; i++) {
        const dx = -18 - i * 9,
          dy = Math.sin(t * 0.013 + i) * 4,
          sz = 7 + i * 1.6;
        const smoke = ctx.createRadialGradient(dx, dy, 0, dx, dy, sz);
        smoke.addColorStop(0, i < 3 ? "#ffab48dd" : "#ffe6c769");
        smoke.addColorStop(1, "#faf6fb00");
        ctx.fillStyle = smoke;
        ctx.fillRect(dx - sz, dy - sz, sz * 2, sz * 2);
      }
      if (s.g === 5) {
        ctx.rotate(t * 0.008);
        ring(0, 0, 12, "#1b0835", 1, true);
        ring(0, 0, 11, "#c288ff", 2);
        ctx.scale(1, 0.38);
        ring(0, 0, 21, "#ffd2ff", 3);
      } else {
        const size = s.g === 4 ? 1.55 : 1;
        ctx.scale(size, size);
        cut(
          "#241329",
          -14,
          -5,
          -19,
          -11,
          -9,
          -10,
          -2,
          -5,
          6,
          -5,
          13,
          0,
          6,
          5,
          -2,
          5,
          -9,
          10,
          -19,
          11,
          -14,
          5,
        );
        box(
          -13,
          -5,
          18,
          10,
          lacquer(-5, 10, "#ffffff", tint[s.g], "#752445"),
          3,
        );
        cut("#fc4e4d", 4, -5, 12, 0, 4, 5);
        box(-11, -4, 3, 8, "#36214d");
      }
    }
    ctx.restore();
  }
  fx = fx.filter((f) => {
    if(f.kind==="fang")return t-f.t<190;
    const big = f.kind === "boom";
    const u =
      Math.max(0, t - f.t) /
      (big ? 760 : f.kind === "ko" ? 670 : f.kind === "hit" ? 460 : 290);
    if (u > 1) return false;
    if (
      f.kind !== "ray" &&
      !big &&
      (Math.abs(f.x - cx) > w / scale / 2 + 155 ||
        Math.abs(f.y - cy) > h / scale / 2 + 155)
    )
      return true;
    ctx.save();
    ctx.globalAlpha = 1 - u;
    if (big && Math.hypot(me!.x - f.x, me!.y - f.y) < f.z)
      ctx.globalAlpha *= 0.68;
    ctx.translate(f.x, f.y);
    if(f.kind==="kit"){trace(ctx,f.z,f.angle-f.x,f.sourceX-f.y,u)}else if (f.kind === "repair") {
      ring(0,0,55+40*u,"#71ffaf",4);
      for (let i=-2;i<=2;i++) {
        const y = -45 - (el("still").checked ? 0 : u*78) + 13*Math.abs(i);
        box(i*29-2,y,4,16,"#88ffc2");
        box(i*29-8,y+6,16,4,"#88ffc2");
      }
    } else if (f.kind === "dust" || f.kind === "land") {
      spray(ctx, land, f.x, f.y, u, f.kind === "land", reducedFX());
    } else if (f.kind === "warp") {
      riftBurst(u, f.z);
    } else if (f.kind === "ko") {
      for (let i = 0; i < 18; i++) {
        ctx.save();
        ctx.rotate(i * 2.4);
        ctx.translate(Math.sqrt(u) * (45 + i * 4), 0);
        ctx.rotate(u * 13 + i);
        box(-5, -3, 11, 7, colors[i % 8], 1);
        ctx.restore();
      }
      ctx.rotate(-0.18);
      box(-24, -15, 48, 27, "#141331", 6);
      label("KO!", 0, 6, 19);
    } else if (f.kind === "hit" && f.z === id && f.name !== id) {
      ctx.globalAlpha = 1 - u * 0.68;
      ctx.strokeStyle = "#140d25";
      ctx.lineWidth = 4;
      const heavy = f.angle >= 35;
      const size = heavy ? 22 : 17;
      const lift = el("still").checked ? 34 : 30 + u * 39;
      ctx.font = "900 " + size + "px system-ui";
      ctx.textAlign = "center";
      const damage=(f.head?"⌖ ":"")+f.angle;
      ctx.strokeText(damage, 12, -lift);
      ctx.fillStyle = f.head?"#ff8197":heavy ? "#ffdc6d" : "#ffffff";
      ctx.fillText(damage, 12, -lift);
    } else if (f.kind === "dash") {
      ctx.scale(f.z, 1);
      for (let i = 0; i < 6; i++)
        box(-80 - u * 35, i * 6 - 18, (1 - u) * (25 + 11 * i), 2, "#75ffff");
    } else if (f.kind === "ray") {
      ctx.strokeStyle = "#99ffff";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(f.z - f.x, f.name - f.y);
      ctx.stroke();
    } else if (f.kind === "fire") {
      if(f.z<=2 && !reducedFX() && !el("still").checked){
        ctx.save();
        ctx.translate(13*Math.cos(f.angle)-u*32*Math.sign(Math.cos(f.angle)),5-80*u+115*u*u);
        ctx.rotate(u*12);
        box(-5,-2,10,5,"#3a2235",1);
        box(-4,-1,8,3,f.z===1?"#ff5c38":"#ffcc51");
        box(-4,-1,2,3,"#fff0ba");
        ctx.restore();
      }
      ctx.rotate(f.angle);
      if (u < 0.35 && !el("dim").checked) {
        const flash = (1 - u / 0.35) * (f.z === 2 ? 47 : f.z ? 33 : 20);
        ctx.save();
        ctx.translate(lengths[f.z], 1);
        cut(
          tint[f.z],
          0,
          0,
          flash * 0.45,
          -flash * 0.45,
          flash * 0.36,
          -4,
          flash,
          0,
          flash * 0.4,
          4,
          flash * 0.5,
          flash * 0.45,
        );
        cut("#fffdd9", 0, -3, flash * 0.72, 0, 0, 3);
        ctx.restore();
      }
      box(15 - u * 32, 8 + u * u * 74, 8, 4, "#ffc54e");
    } else {
      if (big) detonate(ctx, f.z, u, reducedFX(), el("dim").checked);
    }
    ctx.restore();
    return true;
  });
  ctx.setTransform(rw/w,0,0,rh/h,0,0);
  if (!state.arena && !reducedFX())
    foreground(ctx, cx, cy, w, h, el("still").checked ? 0 : t);
  if (!el("dim").checked && flash > 0.01) {
    ctx.globalAlpha = flash;
    box(0, 0, w, h, "#fff1b7");
    ctx.globalAlpha = 1;
  }
  if(observing)return;
  const opaque = "#0b102aed",
    cyan = "#69f7ff";
  box(11, 11, 196, 81, opaque, 13);
  box(18, 19, 43, 32, "#35406a", 8);
  ctx.save();
  ctx.translate(16, 34);
  ctx.scale(0.78, 0.78);
  blaster(me.g, colors[me.c], t);
  ctx.restore();
  label(guns[me.g], 113, 34, 13);
  label(me.g ? String(me.ammo) : "∞", 184, 35, 17);
  label("HP", 31, 61, 10);
  label("JET", 31, 79, 10);
  box(47, 53, 149, 8, "#333b59");
  box(47, 71, 149, 7, "#333b59");
  box(47, 53, 1.49 * Math.min(100,Math.max(0, me.h)), 8, me.h <= 30 ? "#ff5465" : "#87f878");
  box(47, 71, 1.49 * me.fuel, 7, cyan);
  for (let i = 1; i < 5; i++) box(47 + 29.8 * i, 53, 2, 8, opaque, 0);
  const overtime = state.mode===Mode.Siege && state.t>=4200;
  const seconds = Math.max(0, Math.ceil(((hunt?7200:overtime ? 4800 : 4200) - state.t) / 20));
  const order = ranked(state.ps);
  box(w / 2 - 77, 12, 154, 49, opaque, 12);
  label(
    (hunt?"W "+hunt.score[0]+" – "+hunt.score[1]+" R    ":"")+Math.floor(seconds / 60) +
      ":" +
      String(seconds % 60).padStart(2, "0") +
      (hunt?"":"   •   ") +
      (hunt?"":state.mode===Mode.GunGame?me.k+" / 6":state.mode===Mode.Infection?sides(Mode.Infection)[me.team]:state.mode===Mode.CaptureFlag?factions[me.team]+" "+state.flags[me.team].score+"–"+state.flags[1-me.team].score:state.mode===Mode.LastStanding?state.ps.filter(p=>p.online&&!p.dead).length+" alive":state.mode===Mode.Siege ? factions[me.team] : points(me) + " / 15"),
    w / 2,
    32,
    15,
  );
  label(
    hunt?factions[me.team]+" • "+state.ps.filter(p=>p.team===me!.team).length+"v"+state.ps.filter(p=>p.team!==me!.team).length:"#"+
      (order.findIndex((o) => o.id === id) + 1) +
      "    " +
      (overtime ? "SUDDEN DEATH" : modes[state.mode].toUpperCase()),
    w / 2,
    49,
    10,
  );
  if(hunt){
    const b=beacon(state.t,state.arena);
    const target=state.mana||state.titan||b;
    const goal=state.mana?"ABSORB 4s • +8":state.titan?"KILL INFECTED • +5":"HOLD RIFT • +1 / 4s";
    const gap=hunt.gaps.filter(([side])=>side===me!.team).sort((a,b)=>a[1]-b[1])[0];
    box(w/2-103,63,206,22,opaque,7);
    label(goal+" • "+Math.round(dist(me,target)/18)+"m"+(gap?" • "+Math.ceil(gap[1]/20)+"s":""),w/2,78,11);
    if(!state.mana&&!state.titan)objectiveArrow(w,h,b,"#ffd846");
  }
  if(state.mode===Mode.LastStanding&&!me.dead&&Math.hypot(me.x-5760,me.y-2304)>ringSize(state.t)-360)
    label((me.x>5760?"◀ ":"▶ ")+"SAFE ZONE "+(me.y>2304?"↑":"↓"),w/2,98,15);
  if(state.mode===Mode.CaptureFlag){
    const f=state.flags[1-me.team],target=f.carrier===id?state.flags[me.team]:f;
    label((target.x>me.x?"▶ ":"◀ ")+(target===f?"STEAL":"RETURN")+"  "+Math.round(dist(me,target)/18)+"m",w/2,99,13);
  }
  if (state.mode === Mode.Rush) rushHud(w, h);
  if (state.core) heistHud(w, h);
  if (state.mode === Mode.Siege) {
    const home = state.bases[me.team];
    const danger = state.t - home.hit < 65;
    box(w/2-92,64,184,37,opaque,8);
    state.bases.forEach((base,i) => {
      const x = w/2-85+i*89;
      label((i===me!.team?"HOME ":"RAID ") + Math.ceil(base.hp/10)+"%", x+40,80,11);
      box(x,86,81,6,"#36344e");
      box(x,86,81*base.hp/integrity,6,banners[i]);
    });
    objectiveArrow(w,h,state.bases[1-me.team],banners[1-me.team]);
    if (danger || dist(me,home)>650) objectiveArrow(w,h,home,danger?"#ffde64":banners[me.team]);
  }
  if (state.crown) {
    const king = state.ps.find((o) => o.id === state.crown);
    if (king) {
      box(w / 2 - 87, 65, 174, 23, "#69380be0", 10);
      label(
        "♛  " +
          (king.id === id ? "YOU" : king.name) +
          "   +1 in " +
          Math.max(0, Math.ceil((state.nextAward - state.t) / 20)) +
          "s",
        w / 2,
        81,
        11,
      );
    }
  }
  box(w - 209, 12, 143, 42, opaque, 10);
  label(
    powers[me.power] + " " + (me.cd ? Math.ceil(me.cd / 20) + "s" : "◆"),
    w - 137,
    29,
    13,
  );
  label(
    me.dashCd ? "Dash  " + (me.dashCd / 20).toFixed(1) + "s" : "Dash ready",
    w - 137,
    45,
    10,
  );
  if(state.living){
    const info=me.nap>state.t?"KO "+Math.ceil((me.nap-state.t)/20)+"s":me.asc>state.t?"ASCENDED "+Math.ceil((me.asc-state.t)/20)+"s":me.fusion>state.t?"FUSED":me.dragon>state.t?"WYRM":stages[me.rank];
    box(12,118,194,22,opaque,7);label(pets[me.pet]+" • "+info,109,132,11);
    box(18,136,Math.max(2,182*me.xp/120),2,hues[me.pet],1);
    const sub=me.morph>state.t?forms[me.form]+" "+Math.ceil((me.morph-state.t)/20)+"s":me.mutant>=0?guns[me.mutGun]+" • "+mutations[me.mutant]:me.job>=0?jobs[me.job]:"Contract complete";
    label(sub,109,154,11);
    if(state.mana&&state.mana.owner!==id){
      const range=Math.round(dist(me,state.mana)/18);
      label("◆ MANA  "+range+"m  •  "+Math.ceil((state.mana.expires-state.t)/20)+"s",w/2,136,12);
    }
    if(state.mana?.owner===id)label("ABSORBING • "+Math.ceil((80-state.t+state.mana.since)/20)+"s",w/2,h*.67,15);
    if(state.mana)objectiveArrow(w,h,state.mana,"#ff77fa");
    for(const p of state.ps)if(p.asc>state.t&&p.id!==id)objectiveArrow(w,h,p,"#ffdc5f");
  }
  const kitLeft=me.proto>=0?0:Math.max(0,(me.kitAt||0)-state.t);
  const item=me.proto>=0?prototypes[me.proto]:me.star?"Starfall":kits[me.kit||0];
  box(12,94,194,21,opaque,7);
  label((touch?"":"R • ")+item+(kitLeft?"  "+(kitLeft/20).toFixed(1)+"s":"  ◆")+(me.slow?"  SLOW":""),109,109,11);
  let line = 0;
  for (const k of feed)
    if (k.end > t) {
      const y = 119 + line++ * 24;
      box(12, y, 194, 21, "#0b102aba", 6);
      label(k.text, 109, y + 14, 10);
    }
  if (streakTime && t - streakTime < 1350 && !me.dead) {
    const y = h * 0.36 - (t - streakTime) * 0.02;
    box(w / 2 - 67, y - 22, 134, 31, "#271447dd", 10);
    label(streakText, w / 2, y, 17);
  }
  if (wound && t - wound < 550 && !me.dead) {
    const px = w / 2 + (pose.x - cx) * scale,
      py = h / 2 + (pose.y - cy) * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(woundAngle);
    ctx.globalAlpha = Math.min(1, (550 - t + wound) / 280);
    cut("#ff345e", 59, -12, 79, 0, 59, 12, 65, 0);
    ctx.restore();
  }
  if (state.t > 110 && !me.dead && me.h < 65 && me.regen === 0) {
    box(12, 94, 100, 18, opaque, 7);
    label("+ RECOVERING", 62, 107, 10);
  }
  if (state.t < 110 && !touch && w > 730) {
    box(w / 2 - 316, h - 44, 632, 32, "#131331db", 16);
    label(
      "A/D MOVE  W JET  S DIVE  SHIFT DASH  E SWAP  Q POWER  R GEAR  X HIT  F USE",
      w / 2,
      h - 23,
      13,
    );
  }
  if (touch) {
    pads[3].textContent=kitLeft?Math.ceil(kitLeft/20)+"s":"GEAR";
    pads[4].textContent=me.fistAt>state.t?"…":"MELEE";
    pads[2].textContent = me.dashCd ? (me.dashCd / 20).toFixed(1) : "DASH";
    pads[0].textContent = me.cd ? Math.ceil(me.cd / 20) + "s" : "POWER";
  }
  if (touch) {
    for(const [i,pad] of sticks.entries())if(pad.active){
      const col=i?"#ffcd70":"#5bf6fc";
      ring(pad.x,pad.y,46,"#04112855",1,true);
      ring(pad.x,pad.y,46,col+"88",1.6);
      ring(pad.x+pad.dx,pad.y+pad.dy,15,col+"99",1,true);
      ring(pad.x+pad.dx,pad.y+pad.dy,15,"#ffffffcc",1.4);
    }
    if(state.t<80&&!sticks.some(p=>p.active)){
      label("DRAG TO MOVE  ↑  FLY",w*.24,h*.64,11);
      label("HOLD + DRAG TO FIRE",w*.76,h*.64,11);
    }
  }
  if (!touch) {
    if (me.delay) {
      ctx.strokeStyle = "#ffdf7e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        mx,
        my,
        14,
        -Math.PI / 2,
        Math.PI *
          (1.5 - 2 * Math.min(1, me.delay / [2, 15, 12, 24, 18, 18][me.g])),
      );
      ctx.stroke();
    }
    ring(mx, my, 9, "#161331", 3);
    ring(mx, my, 8, t < hitUntil ? "#ff3863" : "white", t < hitUntil ? 5 : 2);
  }
  if (marker) {
    objectiveArrow(w,h,marker,"#ffdf49");
    box(w/2-71,108,142,20,"#1a132ae8");
    label((teams(state.mode) ? "RALLY " : "WAYPOINT ")+Math.round(dist(me,marker)/18)+"m • "+Math.ceil((marker.until-state.t)/20)+"s", w/2,122,11);
  }
  if (state.titan) objectiveArrow(w,h,state.titan,"#ff8c35");
  if (state.storm) {
    const y = marker ? 145 : 117;
    box(w/2-80,y-14,160,21,"#231838ef",6);
    label(anomalies[state.storm]+" • "+Math.ceil((state.stormEnd-state.t)/20)+"s",w/2,y,12);
  }
  compass(w, h);
  if(watching)label("SPECTATING  •  "+watching.name,w/2,h-54,15);
  else if (me.dead) {
    box(w / 2 - 155, h / 2 - 44, 310, 88, opaque, 18);
    label("KO  •  " + deathBy, w / 2, h / 2 - 7, Math.min(19,414/(deathBy.length+6)));
    label("Back in " + (me.dead / 20).toFixed(1) + "s", w / 2, h / 2 + 20, 15);
  }
}
requestAnimationFrame(frame);

// Public hunt camera. At continent scale draw the terrain mask instead of loading every tile.
const observer={...player(-1,"Observer",0,0),dead:1,x:W/2,y:H/2};
const gallery=el("gallery"),pointers=new Map<number,{x:number,y:number}>();
let viewX=W/2,viewY=H/2,magnification=1,following=false;
function wideView(){viewX=W/2;viewY=H/2;magnification=1;following=false}
function setGallery(on:boolean){
  if(on===observing)return;
  observing=on;gallery.hidden=!on;document.body.classList.toggle("spectating",on);
  reset();pending=[];pointers.clear();wideView();if(on)followFight();skipFilm();board.hidden=true;
  el("huntFeed").hidden=true;
  if(!on&&hunt){
    const side=state.ps.find(p=>p.id===id)?.team;
    say("Deployed • "+factions[side??0]+" • Friendly fire ON");sound("ready")
  }
}
function galleryStatus(h:ArenaInfo){
  const i=h.queue.indexOf(id),wait=Math.ceil((h.waits[i]||0)/20);
  const bots=state.ps.filter(p=>p.bot).length;
  const eta=deployment(h.waits,h.gaps,bots,i);
  const seconds=eta===null?null:Math.ceil(eta/20);
  const mine=seconds!==null?"Deploy in ~"+seconds+"s":wait?"Cooldown "+wait+"s • Awaiting seat":"Awaiting seat";
  const humans=state.ps.length-bots;
  const line=el("matchline");
  if(i>=0&&seconds!==null&&seconds>0&&seconds<=3&&line.dataset.cue!==String(seconds))sound("ready");
  line.dataset.cue=String(seconds);
  line.classList.toggle("imminent",seconds!==null&&seconds<=3);
  const left=Math.max(0,Math.ceil((7200-state.t)/20));
  el("league").textContent="MU  /  "+Math.floor(left/60)+"∶"+String(left%60).padStart(2,"0")+"     WARDENS  "+h.score[0]+"  –  "+h.score[1]+"  RAVAGERS";
  line.textContent=(i<0?"Watch • "+humans+" live + "+bots+" AI • "+h.queue.length+" queued":"#"+(i+1)+" in line • "+mine)+
    " • "+(state.mana?"Mana +8":state.titan?"Infected +5":"Rift +1");
  el("line").textContent=i<0?"Join queue":"Leave queue";
}
function galleryScale(){
  const z=Math.min((innerWidth-18)/W,Math.max(80,innerHeight-126)/H)*magnification;
  if(following){
    const live=state.ps;
    if(performance.now()>cutAt||!live.some(p=>p.id===subject)){
      const target=state.mana||state.titan||beacon(state.t,state.arena);
      let best=-Infinity;
      for(const p of live){
        const score=(performance.now()-(recoil.get(p.id)??-Infinity)<600?3:0)+
          live.filter(o=>o.team!==p.team&&dist(o,p)<640).length*2+
          (dist(p,target)<550?2:0)+(p.id===subject?.5:0);
        if(score>best){best=score;subject=p.id}
      }
      cutAt=performance.now()+2400;
    }
    const focus=drawnPilots.get(subject)||live.find(p=>p.id===subject)||state.titan||state.mana;
    if(focus){viewX=focus.x;viewY=focus.y}
  }
  const limit=(v:number,l:number,r:number)=>r>=l/2?l/2:Math.max(r,Math.min(l-r,v));
  viewX=limit(viewX,W,innerWidth/(2*z));viewY=limit(viewY,H,innerHeight/(2*z));
  return z;
}
function zoomView(f:number,x=innerWidth/2,y=innerHeight/2){
  const old=galleryScale();
  magnification=Math.min(38,Math.max(1,magnification*f));
  const delta=1/old-1/galleryScale();
  viewX+=(x-innerWidth/2)*delta;viewY+=(y-innerHeight/2)*delta;
}
el("plus").onclick=()=>zoomView(1.7);
el("minus").onclick=()=>zoomView(1/1.7);
el("wide").onclick=wideView;
let cutAt=0,subject=-1;
function followFight(){
  following=true;cutAt=0;
  magnification=Math.max(innerWidth/1560,innerHeight/900)/Math.min((innerWidth-18)/W,Math.max(80,innerHeight-126)/H);
}
el("follow").onclick=followFight;
gallery.onwheel=e=>{e.preventDefault();zoomView(e.deltaY<0?1.25:.8,e.clientX,e.clientY)};
gallery.onpointerdown=e=>{
  if((e.target as HTMLElement).closest("button"))return;
  following=false;gallery.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
};
gallery.onpointermove=e=>{
  const old=pointers.get(e.pointerId);if(!old)return;
  const point={x:e.clientX,y:e.clientY};
  const other=[...pointers.values()].find(p=>p!==old);
  if(other)zoomView(dist(other,point)/Math.max(1,dist(other,old)),(point.x+other.x)/2,(point.y+other.y)/2);
  else{const z=galleryScale();viewX-=(point.x-old.x)/z;viewY-=(point.y-old.y)/z}
  pointers.set(e.pointerId,point);
};
gallery.onpointerup=gallery.onpointercancel=gallery.onlostpointercapture=e=>{pointers.delete(e.pointerId)};
function overview(w:number,h:number,t:number){
  const x=(u:number)=>w/2+(u-viewX)*scale,y=(v:number)=>h/2+(v-viewY)*scale;
  const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#142953");sky.addColorStop(1,"#080a25");
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  ctx.save();
  const flare=ctx.createRadialGradient(w*.5,h*.45,5,w*.5,h*.45,w*.5);
  flare.addColorStop(0,"#45509766");flare.addColorStop(1,"#19163500");
  ctx.fillStyle=flare;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle="#67e6ff88";ctx.strokeRect(x(0),y(0),W*scale,H*scale);
  for(const [i,n] of hunt!.score.entries()){
    const count=state.ps.filter(p=>p.team===i).length;
    for(let j=0;j<4;j++){ctx.fillStyle=j<count?banners[i]:"#3b4361";ctx.fillRect(i?w-30-j*20:14+j*20,61,16,5)}
  }
  ctx.globalAlpha=.62;minimap(ctx,x(0),y(0),W*scale);ctx.restore();
  ctx.strokeStyle="#71bbed32";ctx.lineWidth=1;
  for(let i=0;i<=W;i+=576)ctx.strokeRect(x(i),y(0),576*scale,H*scale);
  for(const gate of state.arena>=2?portals[state.arena]:state.arena?doors:gates)ring(x(gate.x),y(gate.y),4,"#b182fd",1.5);
  for(const s of state.shots)ring(x(s.x),y(s.y),2,"#ffec92",1,true);
  for(const f of fx)if(f.kind==="boom"&&t-f.t<550)ring(x(f.x),y(f.y),Math.max(1,(t-f.t)*scale*.5),"#ff9555");
  fx=fx.filter(f=>t-f.t<760);
  const obj=state.mana||state.titan||beacon(state.t,state.arena);
  const col=state.mana?"#ee7bff":state.titan?"#ff9342":"#ffe361";
  const wash=ctx.createRadialGradient(x(obj.x),y(obj.y),2,x(obj.x),y(obj.y),60);
  wash.addColorStop(0,col+"91");wash.addColorStop(1,col+"00");
  ctx.fillStyle=wash;ctx.fillRect(x(obj.x)-60,y(obj.y)-60,120,120);
  ring(x(obj.x),y(obj.y),14+3*Math.sin(t/160),col,3);
  label(state.mana?"MANA":state.titan?"INFECTED":"RIFT",x(obj.x),y(obj.y)-23,12);
  for(const p of state.ps){
    const u=x(p.x),v=y(p.y);
    ring(u,v,8,"#0b122b",1,true);ring(u,v,6,banners[p.team],1,true);
    ctx.fillStyle=banners[p.team];ctx.fillRect(u-14,v+10,28*p.h/100,3);
    if(!p.bot||magnification>1.5)label(p.name,u,v-12,11);
  }
}
