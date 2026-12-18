import {Mode} from "./modes.ts";

import type {Game,Pilot} from "./game.ts";
import {lava,train,ringSize} from "./frontiers.ts";
import {hazard} from "./arsenal.ts";
export type Flag={x:number,y:number,home:{x:number,y:number},carrier:number,score:number,reset:number};
export function equip(p:Pilot){
 p.g=p.slot=Math.min(5,p.k);p.ammo=99;
}
export function advance(g:Game){
 const {t,arena:a,mode:m}=g;
 if(m<Mode.GunGame&&a===4&&t%260!==190)return;
 const active=g.ps.filter(p=>p.online);
 if(a===2&&t%260===150){
   const vent=[1180,3910,5690,7240,10640][Math.floor(t/260)%5];
   for(let i=0;i<4;i++)hazard(g,"strike",{x:vent+250-i*85,y:2910-i*348},-1,32+i*5,5);
 }
 if((a===2||a===4)&&t%260===190&&active.length){
   const p=active[Math.floor(t/260)%active.length];
   for(let i=-2;i<=2;i++)hazard(g,"rock",{x:p.x+i*115,y:Math.max(32,p.y-285)},-1,32,i);
 }
 for(const p of active){
   if(p.dead)continue;
   if(a===2&&p.y>lava(t)&&t%5===0)g.hurt(p,-1,26,0,-20,{kind:"fire",x:p.x,y:p.y});
   if(a===3&&Math.abs(p.y-2360)<52&&Math.abs(p.x-train(t))<18)
     g.hurt(p,-1,80,36,-24,{kind:"debris",x:p.x,y:p.y});
   if(m===Mode.LastStanding&&Math.hypot(p.x-5760,p.y-2304)>ringSize(t)&&t%5===0)
     g.hurt(p,-1,t>=3300?50:10,0,0,{kind:"void",x:p.x,y:p.y});
   if(m===Mode.GunGame&&p.g!==Math.min(p.k,5))equip(p);
 }
 if(m<Mode.GunGame)return;
 const end=(id:number)=>{g.winner=id;g.phase=2};
 if(m===Mode.GunGame){
   const leader=[...active].sort((a,b)=>b.k-a.k)[0];
   if(leader&&(leader.k>=6||t>=4200))end(leader.id);
 }
 if(m===Mode.Infection){
   const held=(team:number)=>g.ps.some(p=>!p.online&&p.team===team&&(g.grace.get(p.id)??0)>t);
   if(!active.some(p=>p.team===0)&&(!held(0)||t>=4200))end(1);
   else if(t>=4200)end(0);
   else if(!active.some(p=>p.team===1)&&!held(1)&&g.contested){
     if(active.length===1)end(0);
     else if(active.length>1)active[0].team=1;
   }
 }
 if(m===Mode.CaptureFlag){
   for(const [side,f] of g.flags.entries()){
     const home=()=>Object.assign(f,f.home,{carrier:0,reset:0});
     const carrier=active.find(p=>p.id===f.carrier);
     if(f.carrier&&(!carrier||carrier.dead)){f.carrier=0;f.reset=t+220}
     if(f.carrier&&carrier){
       f.x=carrier.x;f.y=carrier.y;
       const own=g.flags[carrier.team];
       if(!own.carrier&&!own.reset&&Math.hypot(f.x-own.x,f.y-own.y)<92){
         own.score++;carrier.bonus+=3;home();
         if(own.score===3)return end(carrier.team);
       }
     }else{
       if(f.reset&&t>=f.reset)home();
       for(const p of active)if(!p.dead&&Math.hypot(f.x-p.x,f.y-p.y)<76){
         if(p.team!==side){f.carrier=p.id;p.safe=0;break}
         if(f.reset){home();break}
       }
     }
   }
   if(t>=4200){const d=g.flags[0].score-g.flags[1].score;end(d===0?-1:d>0?0:1)}
 }
 if(m===Mode.LastStanding){
   const alive=active.filter(p=>!p.dead);
   if(t<4200&&alive.length<=1&&g.ps.some(p=>!p.online&&!p.dead&&(g.grace.get(p.id)??0)>t))return;
   if((g.contested&&alive.length<=1)||!alive.length||t>=4200)end(alive.length===1?alive[0].id:-1);
 }
}
