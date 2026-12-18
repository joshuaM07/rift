import {Mode} from "./modes.ts";




import {Hunt} from "./hunt.ts";
import { Encoder } from "./wire.ts";
declare const files: Record<string, [string, string]>;
import { Game, idle, player } from "./game.ts";
declare const WebSocketPair: any;
export default {
  async fetch(req: Request, env: any) {
    const url = new URL(req.url);
    if (typeof files !== "undefined" && ["GET", "HEAD"].includes(req.method)) {
      const asset = files[url.pathname === "/" ? "/index.html" : url.pathname];
      if (Array.isArray(asset))
        return new Response(
          req.method === "HEAD"
            ? null
            : ((Uint8Array as any).fromBase64?.(asset[0]) ??
                Uint8Array.from(atob(asset[0]), (c) => c.charCodeAt(0))),
          {
            headers: { "Content-Type": asset[1], "Cache-Control": "no-cache" },
          },
        );
    }
    if (req.headers.get("Origin") !== url.origin)
      return new Response(null, { status: 403 });
    if (
      !(
        await env.LIMIT.limit({
          key: req.headers.get("CF-Connecting-IP") || "local",
        })
      ).success
    )
      return new Response(null, { status: 429 });
    if (url.pathname === "/new" && req.method === "POST")
      return new Response(
        crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase(),
      );
    if (
      (url.pathname!=="/r/MAURITIUS1" && !/^[/]r[/]QUICKPLAY[1-5]$/.test(url.pathname) && !/^\/r\/[A-F0-9]{10}$/.test(url.pathname)) ||
      req.headers.get("Upgrade") !== "websocket"
    )
      return new Response(null, { status: 404 });
    return env.ROOM.get(env.ROOM.idFromName(url.pathname)).fetch(req);
  },
};
export class Room {
  game = new Game();
  hunt?:Hunt;
  viewers=new WeakSet<WebSocket>();
  broadcast=new Encoder(true,true);
  galleryTick=-10;
  galleryOps=0;
  galleryEvents:any[][]=[];
  tactical = new WeakSet<WebSocket>();
  compact = new WeakSet<WebSocket>();
  encoder = new Encoder();
  tracks = new WeakSet<WebSocket>();
  light = new WeakSet<WebSocket>();
  lean = new Encoder(true,true);
  tracked = new Encoder(true);
  peers = new Map<number, WebSocket>();
  leases = new Map<number, number>();
  tokens = new Map<string, number>();
  timer = 0;
  next = 1;
  last = 0;
  publicRoom=false;
  rotation=2;
  intermission=0;
  launchPublic(){
    const g=this.game;
    if(!this.publicRoom || this.intermission || g.phase===1 || this.peers.size<2)return;
    g.arena=g.phase===2?(g.arena+1)%this.rotation:Math.floor(Math.random()*this.rotation);
    g.mode=Mode.Mayhem;
    g.start(0,1,3);
    for(const peer of this.peers.values())this.sync(peer);
    this.run();
  }
  fetch(req:Request) {
    if(new URL(req.url).pathname==="/r/MAURITIUS1")this.hunt??=new Hunt(this.game);
    this.publicRoom=new URL(req.url).pathname.startsWith("/r/QUICKPLAY");
    this.rotation=req.url.includes("QUICKPLAY1")?2:5;
    const [client, ws] = Object.values(new WebSocketPair()) as any[];
    ws.accept();
    let id = 0,
      credits = 90,
      synced = -Infinity,
      at = Date.now(),
      seen = at;
    const g = this.game;
    const timer = setTimeout(() => {
      if (!id) ws.close(4000, "Join timeout");
    }, 15000);
    ws.addEventListener("message", ({ data }: MessageEvent) => {
      const now = Date.now();
      credits = Math.min(90, credits + Math.max(0, now - at) * 0.035);
      at = now;
      if (credits < 1) return;
      credits--;
      if (typeof data !== "string" || data.length > 512)
        return ws.close(4001, "Bad request");
      let m;
      try {
        m = JSON.parse(data);
      } catch {
        return ws.close(4001, "Bad JSON");
      }
      if (!m || m.version !== 6) return ws.close(4001, "Update required");
      if (!id) {
        if (
          m.type !== "join" ||
          typeof m.name !== "string" ||
          !m.name.trim() ||
          !Number.isInteger(m.c) ||
          m.c < 0 ||
          m.c > 7 ||
          ![0,1,2,3,4,5,6].includes(m.power)
        )
          return ws.close(4001, "Invalid pilot");
        if (m.tactical === true) this.tactical.add(ws);
        if(m.light===true)this.light.add(ws);
        else if(m.tracks===true) this.tracks.add(ws);
        else if (m.compact === true) this.compact.add(ws);
        const old = this.tokens.get(m.token);
        if(this.hunt&&!old&&m.watch===true&&this.peers.size-this.game.ps.filter(p=>!p.bot).length>=16)return ws.close(4002,"Spectator stands full");
        if ((!old&&!this.hunt&&g.ps.length>=15)||(this.hunt&&this.peers.size>=24&&!this.peers.has(old!))) return ws.close(4002, "Room full");
        if (!old && m.token) return ws.close(4003, "Room expired • rejoin");
        const token = old ? m.token : crypto.randomUUID();
        id = old || this.next++;
        this.tokens.set(token, id);
        g.inputs.delete(id);
        clearTimeout(this.leases.get(id));
        this.leases.delete(id);
        const prior = this.peers.get(id);
        this.peers.set(id, ws);
        prior?.close(4004, "Connected elsewhere");
        g.grace.delete(id);
        if(old&&this.hunt)this.hunt.reconnect(id);
        else if (old) g.ps.find((p) => p.id === id)!.online = true;
        else {
          const p = player(id, m.name.trim().slice(0, 14), m.c, m.power);
          if(Number.isInteger(m.mutation)&&m.mutation>=0&&m.mutation<5)p.choice=m.mutation;
          if(Number.isInteger(m.pet)&&m.pet>=0&&m.pet<8){p.pet=m.pet;g.living=true}
          if([1,2,3,4,5].includes(m.kit))p.kit=m.kit;
          if ([1,2,3].includes(m.helm)) p.helm=m.helm;
          if ([1,2,3,4,5].includes(m.skinTrail)) p.skinTrail=m.skinTrail;
          if(this.hunt)this.hunt.enter(p,m.watch===true);
          else{g.ps.push(p);g.spawn(p)}
        }
        if (!this.peers.has(g.host)) g.host = id;
        ws.send(JSON.stringify({ id, token }));
        this.sync(ws);
        this.launchPublic();
        this.send();
        this.run();
        return;
      }
      if (this.peers.get(id) !== ws) return;
      if (m.type === "probe" && Number.isFinite(m.stamp)) {
        this.write(ws, JSON.stringify({pong:m.stamp}));
        return;
      }
      if(this.hunt){
        if(m.type==="line"){
          if(m.play===true&&now-synced<350)return;
          synced=now;
          if(m.play===true)this.hunt.enqueue(id);
          else if(m.play===false)this.hunt.leave(id);
          return;
        }
        if(m.type!=="sync"&&(!this.hunt.active(id)||!["input","rally","interact"].includes(m.type)))return;
      }
      if (m.type === "rally") {
        const order = g.rally(id,m.x,m.y);
        if (order) {
          const team = g.ps.find(p=>p.id===id)?.team;
          const reply = JSON.stringify({order:{...order,call:[1,2,3].includes(m.call)?m.call:0}});
          for (const p of g.ps) {
            const peer = this.peers.get(p.id);
            if (p.team === team && peer && this.tactical.has(peer)) this.write(peer,reply);
          }
        }
        return;
      }
      if(m.type==="side"&&!this.publicRoom&&g.phase!==1&&[-1,0,1].includes(m.side))g.ps.find(p=>p.id===id)!.preferred=m.side;
      if (m.type === "start" && !this.publicRoom && id === g.host && g.phase !== 1) {
        g.arena = [1,2,3,4].includes(m.arena) ? m.arena : 0;
        // Island Hunt runs only in the public queue room.
        g.mode = Number.isInteger(m.mode) && m.mode > Mode.Classic && m.mode < Mode.Hunt ? m.mode : Mode.Classic;
        g.unlimited=m.unlimited===true;
        g.start(m.bots, m.difficulty, m.chaos);
        for (const w of this.peers.values()) this.sync(w);
        this.run();
      } else if (m.type === "interact") {
        g.interact(id, m.key);
      } else if (m.type === "sync" && now - synced >= 750) {
        this.sync(ws);
        synced = now;
      } else if (m.type === "input" && g.phase === 1) {
        const prev = g.inputs.get(id);
        if (
          !Number.isSafeInteger(m.n) ||
          m.n <= (prev?.n ?? 0) ||
          !Number.isFinite(m.a) ||
          Math.abs(m.a) > 4 ||
          !Number.isFinite(m.d) ||
          Math.abs(m.d) > 1 ||
          [m.j, m.f, m.e, m.q].some((b) => typeof b !== "boolean")
        )
          return;
        if(this.hunt&&(m.j||m.f||m.q||m.e||m.d||m.dive||m.dash||m.melee||m.useKit))this.hunt.activity(id);
        g.inputs.set(id, {
          n: m.n,
          d: m.d,
          a: m.a,
          j: m.j,
          f: m.f || !!(prev?.f && prev.n > (g.ps.find(p=>p.id===id)?.ack??0)),
          e: m.e || !!prev?.e,
          dive: m.dive === true,
          melee:m.melee===true || !!prev?.melee,
          useKit:m.useKit===true || !!prev?.useKit,
          dash: m.dash === true || !!prev?.dash,
          q: m.q || !!prev?.q,
        });
        seen = Date.now();
      }
    });
    const expire = this.hunt?0:setTimeout(() => ws.close(4005, "Room time limit"), 3600000);
    const stale = setInterval(() => {
      if (this.peers.get(id) === ws && Date.now() - seen > 450) g.inputs.delete(id);
    }, 250);
    ws.addEventListener("close", () => {
      clearTimeout(expire);
      clearInterval(stale);
      clearTimeout(timer);
      if (this.peers.get(id) !== ws) return;
      this.peers.delete(id);
      g.inputs.delete(id);
      if(this.hunt){
        this.hunt.disconnect(id);
        if(!this.peers.size){clearTimeout(this.timer);this.timer=0}
        this.leases.set(id,setTimeout(()=>{
          this.leases.delete(id);
          if(this.peers.has(id))return;
          this.hunt?.forget(id);
          for(const [k,v] of this.tokens)if(v===id)this.tokens.delete(k);
          if(!this.peers.size&&!this.leases.size){this.hunt=undefined;this.game=new Game();this.last=0}
        },25000));
        return;
      }
      g.ps.find((p) => p.id === id)!.online = false;
      g.grace.set(id,g.t+240);
      if (id === g.host) g.host = this.peers.keys().next().value || 0;
      this.send();
      if (!this.peers.size) {
        if(this.publicRoom){
          clearTimeout(this.intermission);
          this.intermission=0;
          g.phase=0;
        }
        clearTimeout(this.timer);
        this.timer = 0;
      }
      this.leases.set(
        id,
        setTimeout(() => {
          this.leases.delete(id);
          if (!this.peers.has(id)) {
            g.grace.delete(id);
            g.ps = g.ps.filter((p) => p.id !== id);
            for (const [k, v] of this.tokens)
              if (v === id) this.tokens.delete(k);
            if (!g.ps.some((p) => !p.bot)) {
              g.ps = [];
              g.brains.clear();
              g.phase = 0;
              g.edits = [];
              g.l = new Game().l;
            }
            this.send();
          }
        }, this.publicRoom?15000:90000),
      );
    });
    return new Response(null, {
      status: 101,
      webSocket: client,
    } as ResponseInit);
  }
  sync(w: WebSocket) {
    this.encoder.base = {};
    this.tracked.base = {};
    this.lean.base = {};
    this.broadcast.base={};
    this.write(w, JSON.stringify({ ...this.game.state(),hunt:this.hunt?.info(), full: this.game.edits }));
  }
  write(w: WebSocket, data: string) {
    if (w.readyState !== 1) return;
    try {
      w.send(data);
    } catch {
      try { w.close(1011, "Reconnect"); } catch {}
    }
  }
  send() {
    const g = this.game;
    const frame = {
      ...g.state(),hunt:this.hunt?.info(),
      events: g.events,
      ops: g.edits.slice(this.last),
    };
    this.last = g.edits.length;
    g.events = [];
    if(this.hunt){
      // Keep two independent delta baselines. Reset both before anyone switches streams.
      let changed=false,watchers=0;
      for(const [id,w] of this.peers){
        const watch=!this.hunt.active(id);
        if(watch)watchers++;
        if(watch!==this.viewers.has(w)){
          changed=true;
          if(watch)this.viewers.add(w);else this.viewers.delete(w);
        }
      }
      if(changed){this.lean.base={};this.broadcast.base={}}
      this.galleryEvents.push(...frame.events);
      const publish=changed||this.galleryTick+2<=g.t||this.galleryTick>g.t;
      let active:string|undefined,summary:string|undefined;
      for(const w of this.peers.values()){
        if(this.viewers.has(w)){
          if(publish)this.write(w,summary??=this.broadcast.encode({...frame,events:this.galleryEvents,ops:g.edits.slice(this.galleryOps)}));
        }else this.write(w,active??=this.lean.encode(changed?{...frame,ops:g.edits.slice(Math.min(this.galleryOps,this.last-frame.ops.length))}:frame));
      }
      if(publish||!watchers){
        this.galleryTick=g.t;this.galleryOps=g.edits.length;this.galleryEvents=[];
      }
      return;
    }
    let lean:string|undefined;
    let full: string | undefined, compact: string | undefined, tracked: string | undefined;
    for (const w of this.peers.values()) {
      this.write(w, this.light.has(w)?(lean??=this.lean.encode(frame)):this.tracks.has(w) ? (tracked ??= this.tracked.encode(frame)) : this.compact.has(w)
        ? (compact ??= this.encoder.encode(frame))
        : (full ??= JSON.stringify(frame)));
    }
  }
  run() {
    if (this.timer || this.game.phase !== 1) return;
    this.last = this.game.edits.length;
    let due = Date.now() + 50;
    const tick = () => {
      const now = Date.now();
      due = Math.max(now - 100, due);
      const before = this.game.t;
      while (now >= due && this.game.phase === 1) {
        if(this.hunt){
          if(this.hunt.step()){
            this.last=this.galleryOps=0;this.galleryTick=-10;this.galleryEvents=[];
            for(const peer of this.peers.values())this.sync(peer);
          }
        }else this.game.step();
        due += 50;
      }
      // Publish once per tick. Coalesce catch-up work after a delayed timer.
      if (this.game.t !== before || this.game.phase !== 1) this.send();
      if(this.publicRoom && this.game.phase!==1){
        this.intermission=setTimeout(()=>{
          this.intermission=0;
          this.launchPublic();
        },8000);
      }
      this.timer = this.game.phase === 1
        ? setTimeout(tick, Math.max(1, due - Date.now()))
        : 0;
    };
    this.timer = setTimeout(tick, 50);
  }
}
