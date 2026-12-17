// All compact peers receive the same ordered baseline. Events and terrain edits stay whole.
const settings=["arena","mode","unlimited","chaos","winner","crown","control","held","storm","stormEnd","nextAward","rev"] as const;
const motion=["x","y","v","w","a","fuel"] as const;
const rows = ["ps", "shots", "drops", "vaults", "hazards"] as const;
type Row = Record<string, unknown>;
type Base = Partial<Record<typeof rows[number], Row[]>>;
export class Encoder {
  readonly tracks:boolean;
  readonly light:boolean;
  constructor(tracks=false,light=false) {this.tracks=tracks;this.light=light}
  base: Base = {};
  previous:Row={};
  encode(frame: any) {
    const out = { ...frame, delta: true };
    if(this.light){
      out.light=true;
      for(const key of settings){
        if(this.base.ps && frame[key]===this.previous[key])delete out[key];
        this.previous[key]=frame[key];
      }
    }
    for (const key of rows) {
      const old = this.base[key];
      let next: Row[] = frame[key];
      // Limit precision only on the outbound copy, never on physics or hit tests.
      if(this.light && next && (key==="ps"||key==="shots")){
        next=next.map(row=>{
          const copy={...row};
          for(const field of motion){
            const n=copy[field];
            if(typeof n==="number")copy[field]=Math.round(n*1000)/1000;
          }
          return copy;
        });
        out[key]=next;
      }
      if(!next){delete this.base[key];continue}
      this.base[key] = next.map(row => ({ ...row }));
      // Array indices shift whenever a projectile expires. Keep authoritative
      // positions and lifetimes, reuse only unchanged projectile metadata.
      if(this.tracks && key==="shots" && old?.length && next.length){
        const byId=new Map(old.map(s=>[s.uid,s]));
        out.shots=next.map(s=>{
          const prev=byId.get(s.uid);
          return prev && prev.bounce===s.bounce && prev.id===s.id &&
            prev.g===s.g && prev.v===s.v && prev.w===s.w
            ? [s.uid,s.x,s.y,s.life] : s;
        });
        out.tracks=true;
        continue;
      }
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
  if(frame.light){
    delete frame.light;
    if(base)for(const k of settings)if(!(k in frame)&&k in base)frame[k]=base[k];
  }
  if(frame.tracks){
    delete frame.tracks;
    const byId=new Map<number,Row>(base.shots.map((s:any)=>[s.uid,s]));
    frame.shots=frame.shots.map((s:any)=>Array.isArray(s)
      ? {...byId.get(s[0]),x:s[1],y:s[2],life:s[3]} : s);
  }
  for (const key of rows) {
    const patch = frame[key];
    if (!patch || Array.isArray(patch)) continue;
    const values = base[key].slice();
    for (const i in patch) values[i] = { ...values[i], ...patch[i] };
    frame[key] = values;
  }
  return frame;
}
