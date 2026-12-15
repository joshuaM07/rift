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
  g.connect(bus);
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
  master.connect(ac.destination);
  music = ac.createGain();
  sfx = ac.createGain();
  music.connect(master);
  sfx.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const b = noise.getChannelData(0);
  for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
  mix();
  document.addEventListener("input", mix);
  let beat = 0;
  setInterval(() => {
    const f = [110, 82.41, 98, 73.42][(beat >> 4) % 4];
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
export function sound(kind: string, g = 0) {
  switch (kind) {
    case "fire":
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
