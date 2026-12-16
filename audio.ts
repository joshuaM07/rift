let ac: AudioContext,
  master: GainNode,
  sfx: GainNode,
  music: GainNode,
  noise: AudioBuffer;
const value = (id: string) =>
  Number((document.getElementById(id) as HTMLInputElement).value) / 100;
function mix() {
  if (!ac) return;
  master.gain.value = value("master") * 0.38;
  sfx.gain.value = value("sfx");
  music.gain.value = value("music") * 0.25;
}
let panorama = 0;
function tone(
  f: number,
  end: number,
  d: number,
  amp: number,
  type: OscillatorType | "noise" = "sine",
  start = 0,
  bus = sfx,
) {
  if (!ac || document.hidden) return;
  const t = ac.currentTime + start,
    g = ac.createGain();
  if (panorama && bus === sfx && ac.createStereoPanner) {
    const pan = ac.createStereoPanner();
    pan.pan.value = panorama;
    g.connect(pan);
    pan.connect(bus);
  } else g.connect(bus);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(amp, t + 0.007);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  if (type === "noise") {
    const o = ac.createBufferSource(),
      filter = ac.createBiquadFilter();
    filter.frequency.value = f;
    o.buffer = noise;
    o.connect(filter);
    filter.connect(g);
    o.start(t);
    o.stop(t + d);
  } else {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(end, t + d);
    o.connect(g);
    o.start(t);
    o.stop(t + d);
  }
}
export function unlock() {
  if (ac) {
    ac.resume();
    return;
  }
  ac = new AudioContext();
  master = ac.createGain();
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 6;
  master.connect(limiter);
  limiter.connect(ac.destination);
  music = ac.createGain();
  sfx = ac.createGain();
  music.connect(master);
  sfx.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const b = noise.getChannelData(0);
  for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
  mix();
  document.addEventListener("input", mix);
  document.addEventListener("click", (e) => {
    if ((e.target as Element).closest("button"))
      tone(560, 760, 0.075, 0.13, "triangle");
  });
  let beat = 0;
  setInterval(() => {
    const f = [110, 82.41, 98, 73.42, 110, 130.81, 98, 82.41][(beat >> 4) % 8];
    if (combat) {
      if (beat % 4 === 0) tone(155, 42, 0.19, 0.52, "sine", 0, music);
      if (beat % 8 === 4) tone(2300, 1, 0.135, 0.28, "noise", 0, music);
      if (beat % 2) tone(6200, 1, 0.055, 0.08, "noise", 0, music);
      if (beat % 8 === 6)
        tone(f * 0.5, f * 0.5, 0.37, 0.5, "triangle", 0, music);
    }
    if (beat % 4 === 0) tone(f, f, 0.8, 0.55, "triangle", 0, music);
    tone(
      f * [2, 3, 4, 6, 3, 4, 6, 8][beat % 8],
      f * 2,
      0.22,
      0.19,
      "sine",
      0,
      music,
    );
    if (!(beat % 8)) tone(950, 50, 1.8, 0.07, "noise", 0, music);
    beat++;
  }, 210);
}
let combat = false;
export function intensity(active: boolean) {
  combat = active;
}
export function sound(kind: string, g = 0, pan = 0) {
  panorama = Number.isFinite(pan) ? Math.max(-0.92, Math.min(0.92, pan)) : 0;
  play(kind, g);
  panorama = 0;
}
function play(kind: string, g: number) {
  switch (kind) {
    case "land":
      tone(110 + g * 2, 38, 0.15, 0.28, "triangle");
      tone(1200, 80, 0.095, 0.14, "noise");
      break;
    case "confirm":
      tone(1050, 1550, 0.06, 0.18, "triangle");
      tone(1520, 1680, 0.05, 0.1, "sine", 0.025);
      break;
    case "chain":
      [660, 880, 1108].forEach((f, i) =>
        tone(f, f * 1.04, 0.17, 0.38, "triangle", i * 0.055));
      break;
    case "kill":
      tone(580, 580, 0.12, 0.48, "triangle");
      tone(870, 920, 0.27, 0.54, "triangle", 0.075);
      break;
    case "dash":
      tone(1500, 1, 0.19, 0.32, "noise");
      tone(410, 65, 0.19, 0.42, "triangle");
      break;
    case "ready":
      tone(440, 880, 0.22, 0.13, "sine");
      break;
    case "fuse":
      for (let i = 0; i < 3; i++)
        tone(
          440 * 1.5 ** i,
          560 * 1.5 ** i,
          0.095,
          0.35,
          "triangle",
          i * 0.083,
        );
      break;
    case "fire":
      if (g === 2) {
        tone(87, 33, 0.32, 0.9);
        tone(3400, 1, 0.15, 0.3, "noise", 0.18);
      }
      if (g === 3) {
        tone(1800, 120, 0.31, 0.38, "sawtooth");
        tone(1100, 190, 0.47, 0.26, "sine", 0.12);
      }
      if (!g) tone(4400, 1, 0.045, 0.22, "noise", 0.033);
      tone(
        [240, 135, 170, 680, 88, 58][g],
        g === 5 ? 320 : 40,
        g ? 0.42 : 0.13,
        0.64,
        "triangle",
      );
      tone(g === 3 ? 6000 : 1800, 1, g ? 0.32 : 0.09, g ? 0.64 : 0.34, "noise");
      break;
    case "boom":
      tone(132, 26, 0.79, 1);
      tone(950, 1, g > 100 ? 1.6 : 0.7, 1, "noise");
      break;
    case "alarm":
      for (let i = 0; i < 5; i++)
        tone(
          g === 4 ? 380 : 99,
          g === 4 ? 720 : 36,
          0.29,
          0.48,
          "triangle",
          i * 0.3,
        );
      break;
    case "warp":
      tone(120, 1020, 0.26, 0.48, "triangle");
      break;
    case "jet":
      tone(680, 1, 0.16, 0.22, "noise");
      break;
    case "hit":
      tone(930, 340, 0.1, 0.36);
      break;
    case "get":
      tone(470, 940, 0.18, 0.44);
      break;
    case "ko":
      tone(310, 55, 0.48, 0.52, "sawtooth");
      break;
    case "win":
    case "loss":
      [330, 415, 494, 660].forEach((f, i) =>
        tone(f, f, 0.58, 0.5, "triangle", (kind === "win" ? i : 3 - i) * 0.12),
      );
  }
}
