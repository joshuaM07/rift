import {Mode,teamModes} from "./modes.ts";


import {hazard} from "./arsenal.ts";
import type { Game, Pilot } from "./game.ts";
import { W, H } from "./world.ts";

export const anomalies = ["", "Jet surge", "Power rush", "Second wind"];
export const titans = ["Bloom Maw", "Eclipse Engine","Cinder Wyrm","Grid Reaper","White Fang"];
export type Titan = {
  corrupted?:boolean; x:number; y:number; hp:number; max:number; next:number; hit:number;
  marks: {x:number;y:number}[];
};
export function spawnTitan(g:Game): Titan | null {
  const pilots = g.ps.filter(p=>p.online && !p.dead);
  if (!pilots.length) return null;
  const lead = pilots[Math.floor(Math.random()*pilots.length)];
  const max = 350 + 85*pilots.length;
  for(let i=0;i<32;i++){
    const a = i*2.4;
    const x = Math.round(lead.x + Math.cos(a)*(340+i*12));
    const y = Math.round(lead.y + Math.sin(a)*310);
    if(x<105 || x>W-105 || y<100 || y>H-120 || !open(g,x,y)) continue;
    return {x,y,max,hp:max,next:g.t+75,hit:-100,marks:[]};
  }
  return null;
}
function open(g:Game,x:number,y:number) {
  return y < H-60 && g.l.clear(x,y) && g.l.clear(x-36,y) && g.l.clear(x+36,y) &&
    g.l.clear(x,y-30) && g.l.clear(x,y+30);
}
export function woundTitan(g:Game,id:number,amount:number) {
  const b = g.titan;
  if(!b || id<=0) return;
  const p = g.ps.find(p=>p.id===id);
  if(!p) return;
  p.raid += Math.min(b.hp,amount);
  b.hp -= amount;
  b.hit = g.t;
  if(b.hp>0) return;
  for(const o of g.ps) if(o.raid>0 && !o.dead && o.online){
    o.trophies++;
    o.h = Math.min(100,o.h+35);
    o.gems = Math.min(3,o.gems+1);
    o.cd = 0;
  }
  if(b.corrupted){
    if(g.mode===Mode.Hunt){
      g.huntScore[p.team]+=5;g.nextTitan=g.t+720;
      g.events.push(["soul",b.x,b.y,0,p.name+" slew the Infected • +5"]);
    }
    g.mana={x:b.x,y:b.y,owner:0,since:g.t,expires:g.t+560};
    g.events.push(["soul",b.x,b.y,0,"RESIDUAL MANA • Stand inside for 4s"],["boom",b.x,b.y,180]);
    g.titan=null;return;
  }
  if(Math.random()<.35)hazard(g,"prize",b,id,480);
  g.events.push(["slain",b.x,b.y,id,p.name],["boom",b.x,b.y,142]);
  g.titan=null;
}
export function chaosStep(g:Game) {
  if(g.chaos & 2){
    if(g.t===g.nextStorm){
      g.storm = 1+(g.lastStorm+Math.floor(Math.random()*(g.lastStorm?2:3)))%3;
      g.lastStorm=g.storm;
      g.stormEnd=g.t+240;
      g.nextStorm=g.t+560+Math.floor(Math.random()*300);
      g.events.push(["storm",0,0,g.storm]);
    }
    if(g.t>=g.stormEnd) g.storm=0;
    if(g.storm) for(const p of g.ps) {
      if(p.dead || !p.online) continue;
      if(g.storm===1) p.fuel=100;
      if(g.storm===2) p.cd=Math.max(0,p.cd-3);
      if(g.storm===3 && g.t%10===0) p.h=Math.min(Math.max(p.h,100),p.h+3);
    }
  }
  const corrupt=g.living&&teamModes.includes(g.mode);
  if(!(g.chaos & 1)&&!corrupt)return;
  if(g.t>=g.nextTitan && !g.titan&&!g.mana){
    g.titan=spawnTitan(g);
    g.nextTitan=g.t+(g.titan?1800:60);
    if(g.titan) {
      for(const p of g.ps) p.raid=0;
      if(corrupt){
        g.titan.corrupted=true;g.titan.hp=g.titan.max=500+30*g.ps.length;
        g.events.push(["soul",g.titan.x,g.titan.y,0,"CORRUPTED PILOT • Both sides hunted"]);
      }else g.events.push(["awaken",g.titan.x,g.titan.y,0]);
    }
  }
  const b=g.titan;
  if(!b) return;
  const targets=g.ps.filter(p=>p.online && !p.dead && !p.safe)
    .sort((a,c)=>distance(a)-distance(c));
  function distance(p:Pilot){return Math.hypot(p.x-b!.x,p.y-b!.y)}
  const target=targets[0];
  if(!target && !b.marks.length) return;
  if(b.corrupted&&target&&!b.marks.length&&g.t%140===0){
    const lead=targets.reduce((a,p)=>p.k>a.k?p:a);
    for(let i=0;i<12;i++){
      const x=Math.round(lead.x+Math.cos(i*2.4)*230),y=Math.round(lead.y+Math.sin(i*2.4)*175);
      if(open(g,x,y)){b.x=x;b.y=y;g.events.push(["warp",x,y]);break}
    }
  }
  const rage=b.hp<=b.max/2;
  if(b.marks.length) {
    if(g.t<b.next) return;
    for(const mark of b.marks){
      g.events.push(["boom",mark.x,mark.y,94]);
      if(b.corrupted){
        const op:[number,number,number,number]=[g.l.rev+1,Math.round(mark.x),Math.round(mark.y),62];
        g.l.apply(op);g.edits.push(op);
        for(const p of targets)if(Math.hypot(p.x-mark.x,p.y-mark.y)<125&&g.l.visible(p,mark)){
          g.hurt(p,-1,40,Math.sign(p.x-mark.x)*18,-16,{kind:"titan",x:mark.x,y:mark.y,radius:125});
          b.hp=Math.min(b.max,b.hp+14);
        }
        continue;
      }
      if(g.arena===4)hazard(g,"rock",mark,-1,27);
      if(g.arena===2)hazard(g,"bomb",mark,-1,18);
      if(!g.arena)hazard(g,"spore",mark,-1,rage?60:36);
      for(const p of targets) if((g.arena ? Math.abs(p.x-mark.x)<55 && Math.abs(p.y-mark.y)<390 :
        Math.hypot(p.x-mark.x,p.y-mark.y)<104) && g.l.visible(p,mark))
        g.hurt(p,-1,32,Math.sign(p.x-mark.x)*18,-16,{kind:"titan",x:mark.x,y:mark.y,radius:94});
    }
    b.marks=[];
    b.next=g.t+(rage?44:68);
  } else if(g.t>=b.next){
    b.marks=targets.filter(p=>distance(p)<850).slice(0,rage?3:1).map(p=>({x:p.x,y:p.y}));
    if(rage && b.marks.length===1){
      const m=b.marks[0],spacing=g.arena?165:210;
      b.marks.push({x:m.x-spacing,y:m.y},{x:m.x+spacing,y:m.y});
    }
    b.next=g.t+(b.marks.length?32:15);
    if(b.marks.length) g.events.push(["fuse",b.x,b.y,0]);
  } else {
    const x=b.x+Math.max(-6,Math.min(6,(target.x+Math.cos(g.t/33)*220-b.x)*0.065));
    const y=b.y+Math.max(-5,Math.min(5,(target.y-125+Math.sin(g.t/22)*58-b.y)*0.07));
    if(open(g,x,b.y)) b.x=Math.round(x);
    if(open(g,b.x,y)) b.y=Math.round(y);
    if(distance(target)>1400 && g.t%80===0){
      const spot=spawnTitan(g);
      if(spot) Object.assign(b,{x:spot.x,y:spot.y});
    }
  }
}
