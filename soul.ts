import {Mode} from "./modes.ts";
import type {Game,Pilot} from "./game.ts";
import {woundTitan} from "./chaos.ts";
import {hazard} from "./arsenal.ts";
export const waterline=(t:number)=>4100-1450*Math.sin(Math.PI*(t%960-660)/300);
export const riftColumn=(t:number)=>[1600,5260,8520,10300][Math.floor(t/960)%4];
export const pets=["Pyrofang","Voltik","Wraith","Bulwark","Leech","Fenrir","Voidling","Frostbite"];
export const hues=["#ff7139","#ffed4a","#c898ff","#50ffe0","#ff407c","#ffb34f","#bc67ff","#8aeaff"];
export const stages=["Hatchling","Awakened","Ascended","Apex"];
export const mutations=["Hellhound","Judgement","Vampire","Fracture","Hydra"];
export const forms=["Worldbreaker","Spectre","Chronos","Leviathan","Stormborn","Devourer"];
export const prototypes=["Pocket Sun","World Eater","God's Finger","Reverse Card","The Eraser","Quantum Roulette","Duplicator","Genesis Bomb"];
export const jobs=["Deal 250 damage","Land 2 KOs","Find 2 gems","Stay airborne 12s"];
export type Mana={x:number,y:number,owner:number,since:number,expires:number};
export const fresh=()=>({xp:0,rank:0,nap:0,freeze:0,asc:0,form:-1,morph:0,proto:-1,dragon:0,fusion:0,pair:0,link:0,
 rivalId:0,losses:0,job:0,air:0,guard:0,mutant:-1,mutGun:-1,skill:0,burn:0,scorch:0,ritual:0});
type Point={x:number,y:number};
const d=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const hostile=(p:Pilot,q:Pilot)=>q!==p&&q.online&&!q.dead&&!q.safe&&(p.team<0||p.team!==q.team);
export const notice=(g:Game,p:Pilot,msg:string)=>g.events.push(["soul",p.x,p.y,p.id,msg]);
export function grow(g:Game,p:Pilot,n:number){
 if(p.rank>=3||!g.living)return;
 p.xp=Math.min(120,p.xp+n);
 const r=p.xp>=120?3:p.xp>=55?2:p.xp>=18?1:0;
 if(r>p.rank){p.rank=r;notice(g,p,pets[p.pet]+" • "+stages[r])}
}
export function rivalry(g:Game,p:Pilot,k:Pilot){
 if(!g.living||p===k)return;
 p.losses=p.rivalId===k.id?p.losses+1:1;p.rivalId=k.id;
 if(p.losses===3)notice(g,p,"NEMESIS • "+k.name);
 if(k.rivalId===p.id){
   if(k.losses>=3){k.gems=Math.min(3,k.gems+2);grow(g,k,32);k.bonus++;notice(g,k,"REVENGE • +1 point")}
   k.rivalId=k.losses=0;
 }
 grow(g,k,k.pet===5?24:9);
}
function carve(g:Game,x:number,y:number,r:number,build=false){
 if(build&&g.ps.some(p=>!p.dead&&d(p,{x,y})<r+36))return;
 const edit:[number,number,number,number]=[g.l.rev+1,Math.round(x),Math.round(y),build?-r:r];
 g.l.apply(edit);g.edits.push(edit);
 g.events.push(["boom",x,y,r]);
}
export function experiment(g:Game,p:Pilot){
 const n=p.proto;p.proto=-1;p.safe=0;
 const v=Math.cos(p.a),w=Math.sin(p.a),x=p.x+v*260,y=p.y+w*260;
 const point={x:Math.max(80,Math.min(11440,x)),y:Math.max(80,Math.min(4520,y))};
 notice(g,p,prototypes[n]);
 if(n===0)for(let i=-2;i<=2;i++)hazard(g,"bomb",{x:point.x+i*68,y:point.y},p.id,12+Math.abs(i)*5,-1);
 if(n===1)g.fields.push({...point,id:p.id,g:5,left:64});
 if(n===2)for(let i=-1;i<=1;i++)hazard(g,"strike",{x:point.x+i*115,y:point.y},p.id,24+i*4,5);
 if(n===3)p.guard=g.t+90;
 if(n===4)for(let i=1;i<=6;i++)carve(g,p.x+i*v*122,p.y+i*w*122,80);
 if(n===5){
   const list=g.ps.filter(o=>o.online&&!o.dead&&!o.safe&&!g.vaults.some(b=>b.owner===o.id));
   const spots=list.map(o=>({x:o.x,y:o.y}));
   if(list.length>1)list.forEach((o,i)=>Object.assign(o,spots[(i+1)%list.length]));
 }
 if(n===6)for(const i of [-1,1,-.6,.6])hazard(g,"echo",p,p.id,130,i);
 if(n===7)for(let i=-2;i<=2;i++)carve(g,point.x+i*92,point.y+Math.abs(i)*64,106,true);
}
export function relic(g:Game,p:Pilot){
 p.proto=Math.floor(Math.random()*8);p.form=Math.floor(Math.random()*6);p.morph=g.t+360;
 notice(g,p,forms[p.form]+" • 18s  /  Gear → "+prototypes[p.proto]);
}
export function atAltar(g:Pick<Game,"gates">,p:Pilot){return p.gems>=3&&g.gates.some(o=>d(o,p)<74)}
function ascend(g:Game,p:Pilot){
 if(g.mode===Mode.Hunt)g.huntScore[p.team]+=8;
 g.mana=null;p.asc=g.t+600;p.h=175;p.nap=0;p.cd=0;grow(g,p,120);
 g.events.push(["soul",p.x,p.y,0,p.name+" ASCENDED • 30s"],["boom",p.x,p.y,215]);
 for(const q of g.ps)if(hostile(p,q)&&d(p,q)<215&&g.l.visible(p,q))g.hurt(q,p.id,35,(q.x-p.x)*.18,-16,{kind:"blast",x:p.x,y:p.y});
}
export function soulStep(g:Game){
 const t=g.t,m=g.mana;
 if(t%960===660){
   g.events.push(["soul",0,0,0,g.arena===2?"Gravity rupture • Dive to escape":"Caverns flooding • Gravity rupture"]);
   const target=g.ps.filter(p=>p.online&&!p.dead).sort((a,b)=>b.k-a.k)[0];
   if(target)for(let i=-2;i<=2;i++)hazard(g,"strike",{x:target.x+i*158,y:target.y+24},-1,38+5*i,5);
 }
 // A tunnelling beast follows a bounded subterranean route.
 const dig=t%960-730;
 if(dig>=0&&dig<160&&dig%10===0){
   const x=riftColumn(t)-720+dig*9,y=Math.round(2660+Math.sin(dig/30)*160);
   carve(g,x,y,80);hazard(g,"rock",{x,y:y-48},-1,25);
 }
 if(m){
   const valid=(p:Pilot)=>p.online&&!p.dead&&d(p,m)<83&&g.l.visible(p,m)&&p.regen<101&&!g.vaults.some(v=>v.owner===p.id);
   const owner=g.ps.find(o=>o.id===m.owner&&valid(o));
   if(t>=m.expires)g.mana=null;
   else if(owner){if(t-m.since>=80)ascend(g,owner)}
   else{
     const next=g.ps.find(valid);m.owner=next?.id||0;m.since=t;
     if(next){next.safe=0;next.buff=0}
   }
 }
 for(const p of g.ps){
   if(!p.online||p.dead)continue;
   if(p.fusion>t&&!g.ps.some(q=>q.id===p.pair&&q.online&&!q.dead&&q.team===p.team&&d(p,q)<420))p.fusion=0;
   if(p.burn>t&&t%8===0){
     g.hurt(p,p.scorch,3,0,0,{kind:"fire",x:p.x,y:p.y});if(p.dead)continue;
   }
   if(p.asc&&p.asc<=t){p.h=Math.min(p.h,100);p.asc=0}
   if(p.morph>t){
     if(p.form===0&&p.dashTime&&t%2===0)carve(g,p.x+55*p.dashDir,p.y,48);
     if(p.form===2&&t%30===0)hazard(g,"slow",p,p.id,30);
     if(p.form===4&&t%40===0)hazard(g,"strike",{x:p.x+Math.cos(p.a)*245,y:p.y+Math.sin(p.a)*245},p.id,18,5);
     if(p.form===5)for(const s of g.shots)if(s.id!==p.id&&d(p,s)<90){s.id=p.id;s.v*=-1;s.w*=-1;s.bounce++}
   }
   if(p.ritual){
     if(!atAltar(g,p)||p.regen>=104)p.ritual=0;
     else if(t>=p.ritual){p.ritual=0;p.gems-=3;p.dragon=t+400;notice(g,p,"ANCIENT WYRM • 20s")}
   }
   if(p.job===3)p.air=!g.l.solid(p.x,p.y+23)?Math.min(240,p.air+1):0;
   if(p.job>=0&&[p.damage>=250,p.k>=2,p.gems>=2,p.air>=240][p.job]){
     p.job=-1;p.star=true;grow(g,p,22);notice(g,p,"Contract • Starfall ready")
   }
   if(t%20===0){
     if(t%60===0&&p.nap<=t)grow(g,p,1);
     if(p.rank===3&&p.team>=0&&p.link<=t&&p.nap<=t){
       const ally=g.ps.find(q=>q!==p&&q.online&&!q.dead&&q.team===p.team&&q.rank===3&&q.link<=t&&q.nap<=t&&d(p,q)<100);
       if(ally){
         p.pair=ally.id;ally.pair=p.id;p.fusion=ally.fusion=t+240;p.link=ally.link=t+750;
         const pair=[p.pet,ally.pet].sort().join("");
         const title=({"01":"Plasma Dragon","67":"Frozen Singularity","34":"Immortal Guardian","25":"Shadow Beast"} as Record<string,string>)[pair]||"Twin Eclipse";
         for(const q of [p,ally])notice(g,q,"FUSION • "+title);
       }
     }
   }
   if(p.nap>t||p.safe||p.power===3&&p.buff||p.ritual||g.mana?.owner===p.id||g.vaults.some(v=>v.owner===p.id))continue;
   const fused=p.fusion>t;
   if(fused&&p.id>p.pair)continue;
   const ally=fused?g.ps.find(q=>q.id===p.pair):undefined;
   const dragon=p.dragon>t||fused;
   const combo=ally?[p.pet,ally.pet].sort().join(""):"";
   if((t+p.id)%(dragon?13:36-4*p.rank))continue;
   const radius=dragon?560:260+p.rank*42;
   let victim:Pilot|undefined,best=Infinity;
   for(const q of g.ps){
     if(!hostile(p,q)||q.power===3&&q.buff)continue;
     const range=d(p,q);
     const score=range-(p.rivalId===q.id&&p.losses>=3?340:0)-(p.pet===5&&q.h<50?180:0);
     if(range<=radius&&score<best&&g.l.visible(p,q)){victim=q;best=score}
   }
   const target=victim||g.titan;
   if(!target||d(p,target)>radius||!g.l.visible(p,target))continue;
   g.events.push(["fang",p.x,p.y,p.pet,target.x,target.y,p.id]);
   const dmg=dragon?20:4+p.rank*2+(p.rank===3&&t%48<24?5:0);
   if(!victim){woundTitan(g,p.id,dmg);grow(g,p,3);continue}
   const q=victim;
   if(p.pet===1||combo==="01"){
     const second=g.ps.find(o=>o!==q&&hostile(p,o)&&d(q,o)<163&&g.l.visible(q,o));
     if(second)g.hurt(second,p.id,dmg*.6,0,0,{kind:"arc",x:q.x,y:q.y});
   }
   if(ally&&combo==="34")ally.h=Math.min(Math.max(100,ally.h),ally.h+10);
   if(p.pet===4||combo==="34")p.h=Math.min(Math.max(100,p.h),p.h+4+p.rank);
   if(p.pet===6||combo==="67"){q.v+=(p.x-q.x)*.024;q.w+=(p.y-q.y)*.024}
   if(p.pet===7||combo==="67")q.freeze=t+10;
   if(p.pet===0||combo==="01"){q.burn=t+21;q.scorch=p.id}
   const bonus=combo==="25"&&q.h<60?18:p.pet===0?3:p.pet===5&&q.h<40?6:p.pet===2&&Math.cos(q.a)*(p.x-q.x)<0?8:0;
   g.hurt(q,p.id,dmg+bonus,0,-2,{kind:"pet",x:q.x,y:q.y,fromX:p.x,fromY:p.y});
   grow(g,p,p.pet===7||p.pet===2&&bonus?5:1);
 }
}
