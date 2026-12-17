import {sites} from "./frontiers.ts";
import type { Game, Pilot } from "./game.ts";
import {woundTitan} from "./chaos.ts";
import type {Cause} from "./finish.ts";
export const kits=["Grapple","Flame","Sticky","Ricochet","Lightning","Orbital","Starfall","Punch","Air kick"];
const cooldown=[55,100,148,94,154,360,26,14,19];
export const drums=[
  [[4680,834],[4820,834],[4960,834],[2450,822],[2670,822],[8120,1102]],
  [[2290,1166],[2430,1166],[2570,1166],[870,1332],[186,1762],[10650,662]],...sites.slice(2).map(row=>[-120,0,120].map(dx=>[row[5][0]+dx,row[5][1]-18]))
];
type XY={x:number;y:number};
export type Hazard=XY & {kind:"bomb"|"strike"|"rock"|"flame"|"echo"|"slow"|"drum"|"prize"|"spore";id:number;end:number;arg:number};
const distance=(a:XY,b:XY)=>Math.hypot(a.x-b.x,a.y-b.y);
const enemy=(p:Pilot,o:Pilot)=>p!==o && o.online && !o.dead && (p.team<0 || p.team!==o.team);
export const hidden=(p:Pilot)=>p.power===3 && !!p.buff;
export function hazard(g:Game,kind:Hazard["kind"],p:XY,id:number,ttl:number,arg=0){
  if(g.hazards.length>=64)return false;
  g.hazards.push({kind,x:Math.round(p.x),y:Math.round(p.y),id,end:g.t+ttl,arg});
  return true;
}
// Reject empty projectile columns before looking up individual fuses.
const columns=drums.map(group=>{
  const bins=new Uint8Array(360);
  for(const [x] of group)bins.fill(1,(x-17)>>5,((x+17)>>5)+1);
  return bins;
});
export function drumHit(g:Game,x:number,y:number,id:number){
  if(!columns[g.arena][x>>5])return false;
  for(let i=0;i<drums[g.arena].length;i++){
    const [a,b]=drums[g.arena][i];
    if(!(g.broken & (1<<i)) && Math.abs(a-x)<17 && Math.abs(b-y)<21){
      if(hazard(g,"drum",{x:a,y:b},id,6,i))g.broken|=1<<i;
      return true;
    }
  }
  return false;
}
export function rupture(g:Game,s:XY & {id:number},radius:number){
  for(const [x,y] of drums[g.arena]){
    if(Math.hypot(s.x-x,s.y-y)<radius+62)drumHit(g,x,y,s.id);
  }
  const bridge=drums[g.arena][1];
  if(g.broken&64 || Math.hypot(bridge[0]-s.x,bridge[1]-s.y)>radius+160)return;
  g.broken|=64;
  for(let i=-2;i<=2;i++){
    const x=bridge[0]+i*100,y=bridge[1]+48;
    const op:[number,number,number,number]=[g.l.rev+1,x,y,72];
    g.l.apply(op);g.edits.push(op);
    hazard(g,"rock",{x,y},s.id,32,i);
  }
}
function damage(g:Game,p:Pilot,o:Pilot,kind:Cause,h:number,force:number,origin:XY=p){
  const a=Math.atan2(o.y-origin.y,o.x-origin.x);
  g.hurt(o,p.id,h,Math.cos(a)*force,Math.sin(a)*force-force*.36,
    {kind,x:o.x,y:o.y,fromX:origin.x,fromY:origin.y});
}
export function activate(g:Game,p:Pilot,melee:boolean){
  if((melee?p.fistAt:p.kitAt)>g.t)return;
  const k=melee?(g.l.solid(p.x,p.y+24)?7:8):p.star?6:p.kit;
  if(melee)p.fistAt=g.t+cooldown[k];
  else p.kitAt=g.t+cooldown[k];
  if(k===6)p.star=false;
  p.safe=0;
  if(hidden(p))p.buff=0;
  let dx=Math.cos(p.a),dy=Math.sin(p.a),x=p.x,y=p.y;
  const path=(a:number,b:number,u:number,v:number)=>g.events.push(["kit",a,b,k,p.id,u,v]);
  if(k===1){
    g.events.push(["burn",p.x,p.y,0,p.id]);
    hazard(g,"flame",p,p.id,14);
    return;
  }
  if(k===5 || k===6){
    const n=k===5?1:3;
    for(let i=0;i<n;i++){
      const aim={x:Math.max(30,Math.min(11490,x+dx*420+(i-1)*(n===3?148:0))),
        y:Math.max(30,Math.min(4578,y+dy*420))};
      hazard(g,"strike",aim,p.id,25+i*5,k);
    }
    return;
  }
  const max=[540,0,465,1050,550,0,0,75,101][k];
  let start:XY=p,turns=0;
  for(let r=0;r<max;r+=6){
    const a=x+dx*6,b=y+dy*6;
    if(a<0 || b<0 || a>11519 || b>4607)break;
    if(g.l.solid(a,b)){
      if(k===3 && turns++<3){
        path(start.x,start.y,x,y);
        start={x,y};
        if(g.l.solid(a,y))dx*=-1;else dy*=-1;
        continue;
      }
      if(k===0){p.v=dx*47;p.w=dy*39-5;p.fuel=Math.min(100,p.fuel+18)}
      break;
    }
    x=a;y=b;
    if(k!==0 && drumHit(g,x,y,p.id))break;
    if(k!==0 && g.titan && distance(g.titan,{x,y})<48){
      woundTitan(g,p.id,k===4?85:50);break;
    }
    if(k!==0 && k!==2 && g.bases[1-p.team] && distance(g.bases[1-p.team],{x,y})<42){
      g.strike(1-p.team,35,p);break;
    }
    const target=g.ps.find(o=>enemy(p,o) && Math.abs(o.x-x)<36 &&
      Math.hypot(o.x-x,o.y-y)<(melee?35:22));
    if(!target)continue;
    if(k===0){
      p.v=dx*30;p.w=dy*27;
      if(!target.safe){target.v-=dx*23;target.w-=dy*18+6}
    }else if(k===2){
      hazard(g,"bomb",target,p.id,32,target.id);
      path(p.x,p.y,x,y);return;
    }else if(k===4){
      const hit=new Set([p.id]);
      let source=p,next:Pilot|undefined=target;
      for(let j=0;j<3 && next;j++){
        const victim:Pilot=next;
        hit.add(victim.id);path(source.x,source.y,victim.x,victim.y);
        damage(g,p,victim,"arc",48-j*12,9,source);
        source=victim;
        next=g.ps.find(o=>enemy(p,o) && !hit.has(o.id) && distance(o,source)<205 && g.l.visible(source,o));
      }
      return;
    }else damage(g,p,target,k===3?"bank":k===7?"punch":"kick",k===3?46:k===7?30:43,melee?34:9,start);
    break;
  }
  if(k===2)hazard(g,"bomb",{x,y},p.id,32,-1);
  path(start.x,start.y,x,y);
}
export function updateHazards(g:Game){
  for(const o of g.ps)if(o.slow)o.slow=false;
  if(!g.hazards.length)return;
  // Remove expired effects in place so chain reactions can enqueue the next fuse.
  for(let i=g.hazards.length-1;i>=0;i--){
    const h=g.hazards[i],left=h.end-g.t,p=g.ps.find(o=>o.id===h.id);
    let done=left<=0;
    if(h.kind==="bomb"){
      const o=g.ps.find(v=>v.id===h.arg && v.online && !v.dead);
      if(o){h.x=Math.round(o.x);h.y=Math.round(o.y)-14}else h.arg=-1;
    }
    if(done && ["drum","bomb","strike"].includes(h.kind)){
      g.blast({...h,g:1},false,h.kind==="drum"?"barrel":h.kind==="bomb"?"sticky":"orbit");
      if(h.kind==="strike")g.events.push(["kit",h.x,h.y-650,h.arg,h.id,h.x,h.y]);
    }
    if(h.kind==="rock"){
      h.y+=Math.min(22,(32-left)*2);
      if(g.l.solid(h.x,h.y+12))done=true;
      if(!done)for(const o of g.ps)if(o.online && !o.dead && distance(o,h)<39){
        g.hurt(o,h.id,38,h.arg*7,24,{kind:"debris",x:h.x,y:h.y});done=true;break;
      }
    }
    if(h.kind==="echo"){
      if(!p || p.dead || !p.online)done=true;
      else{
        const nx=h.x+h.arg*7;
        if(g.l.clear(nx,h.y))h.x=nx;else h.arg*=-1;
      }
    }
    if(h.kind==="slow" && p && !done){
      for(const o of g.ps)if(enemy(p,o) && distance(h,o)<185)o.slow=true;
    }
    if(h.kind==="spore" && left>0 && left%12===0){
      for(const o of g.ps)if(o.online && !o.dead && distance(o,h)<96)g.hurt(o,-1,7,0,-2,{kind:"titan",x:h.x,y:h.y,radius:96});
    }
    if(h.kind==="prize"){
      const winner=g.ps.find(o=>o.online && !o.bot && !o.dead && distance(h,o)<56 && g.l.visible(h,o));
      if(winner){winner.star=true;winner.kitAt=0;done=true;g.events.push(["prize",h.x,h.y,0,winner.id])}
    }
    if(h.kind==="flame"){
      if(!p || p.dead || !p.online)done=true;
      else{
        if(hidden(p))p.buff=0;
        h.x=Math.round(p.x);h.y=Math.round(p.y);h.arg=Math.round(p.a*100);
        if(left%3===0){
          const near=(o:XY)=>distance(p,o)<195 && (o.x-p.x)*Math.cos(p.a)+(o.y-p.y)*Math.sin(p.a)>distance(p,o)*.87 && g.l.visible(p,o);
          for(const o of g.ps)if(enemy(p,o)&&near(o))damage(g,p,o,"fire",14,3);
          if(g.titan && near(g.titan))woundTitan(g,p.id,18);
          for(const [x,y] of drums[g.arena])if(near({x,y}))drumHit(g,x,y,p.id);
        }
      }
    }
    if(done)g.hazards.splice(i,1);
  }
}
