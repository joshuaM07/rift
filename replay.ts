import type { Pilot } from "./game.ts";
import {guns} from "./game.ts";
import {title,type Impact} from "./finish.ts";
import {detonate} from "./spectacle.ts";
import {tumble,type Fall} from "./motion.ts";

type Pose=Pick<Pilot,"x"|"y"|"v"|"w"|"a"|"jet"|"g"|"h">;
type Clip={time:number;victim:Pilot;history:Pose[];hit:Impact;credit:string;fall:Fall};
const tracks=new Map<number,Pose[]>();
let clip:Clip|undefined;
let highlight:Omit<Clip,"time"|"fall">|undefined;
export function clearFilm(){tracks.clear();clip=highlight=undefined}
export function samplePose(p:Pilot){
  if(p.dead || !p.online)return;
  let samples=tracks.get(p.id);
  if(!samples){samples=[];tracks.set(p.id,samples)}
  const {x,y,v,w,a,jet,g,h}=p;
  if(samples.length===10)samples.shift();
  samples.push({x,y,v,w,a,jet,g,h});
}
export function finish(time:number,victim:Pilot,hit:Impact,credit:string,personal:boolean){
  const history=[...(tracks.get(victim.id)??[]),victim];
  tracks.delete(victim.id);
  highlight={victim,hit,credit,history};
  if(personal) playHighlight(time);
}
export function hasHighlight(){return !!highlight}
export function playHighlight(time:number){
  if(!highlight)return;
  const {victim,hit}=highlight;
  const direction=Math.sign(hit.fromX===undefined?victim.x-hit.x:hit.x-hit.fromX)
    ||Math.sign(victim.v)||1;
  clip={...highlight,time,fall:tumble(victim,0,direction)};
}
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
export function replay(c:CanvasRenderingContext2D,t:number,w:number,h:number,low:boolean,dim:boolean,
  scene:(x:number,y:number,zoom:number)=>void, actor:(p:Pilot)=>void,body:(fall:Fall,age:number)=>void){
  if(!clip)return false;
  const {time,hit,credit,history,victim,fall}=clip;
  const ms=t-time;
  if(ms>1830)return false;
  const lead=clamp(ms/680),after=clamp((ms-910)/900);
  const pos=lead*(history.length-1),a=history[Math.floor(pos)],b=history[Math.ceil(pos)];
  const f=Math.hypot(a.x-b.x,a.y-b.y)>140?1:pos%1;
  const p={...victim,...a,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
  const head=hit.kind==="head",voided=hit.kind==="void",blast=!!hit.radius;
  const color=head?"#ff647d":hit.g===5?"#d28cff":blast?"#ffbc56":"#6dfaff";
  const ease=lead*lead*(3-2*lead);
  const zoom=Math.min(w/640,h/375)*(1.18+ease*(head?1.95:blast?.33:.98)-after*.43);
  const follow=blast?.4:head?.7:0;
  const track=voided || hit.g===5?0:clamp(after*3)*.84;
  const x=p.x+(hit.x-p.x)*follow*ease*(1-track)+(fall.joints[1].x-p.x)*track;
  const y=p.y+(hit.y-p.y)*follow*ease*(1-track)+(fall.joints[1].y-p.y)*track-(voided?50:0);
  c.save();
  scene(x,y,zoom);
  if(!after || voided){
    c.save();
    if(voided)c.translate(0,after*after*320);
    actor({...p,h:history[0].h||1});
    c.restore();
  }else if(hit.g===5){
    c.save();
    c.translate(hit.x,hit.y);
    c.rotate(after*4);c.scale((1-after)**2,1-after);
    c.translate(-hit.x,-hit.y);
    actor(p);
    c.restore();
  }else body(fall,after*550);
  c.save();
  c.translate(hit.x,hit.y);
  c.strokeStyle=color;c.fillStyle=color;
  if(hit.fromX!==undefined && hit.fromY!==undefined && lead>.66 && after<.38){
    // Only trace the actual final simulation segment, including reflected rounds.
    const dx=hit.fromX-hit.x,dy=hit.fromY-hit.y;
    const u=clamp((lead-.66)/.34);
    c.globalAlpha=1-after/.38;
    c.lineWidth=hit.g===3?4:2;
    c.beginPath();c.moveTo(dx,dy);c.lineTo(dx*(1-u),dy*(1-u));c.stroke();
    c.beginPath();c.arc(dx*(1-u),dy*(1-u),4,0,7);c.fill();
  }
  if(blast){
    if(!after){
      c.globalAlpha=.85;
      c.setLineDash([6,6]);c.lineWidth=2;
      c.beginPath();c.arc(0,0,hit.radius!*(1.3-.3*lead),0,7);c.stroke();
    }else if(hit.kind==="coil"){
      const target=fall.joints[0];
      c.strokeStyle="#97faff";c.lineWidth=3;c.globalAlpha=1-after;
      c.beginPath();c.moveTo(0,0);
      for(let i=1;i<=12;i++)c.lineTo((target.x-hit.x)*i/12,
        (target.y-hit.y)*i/12+(i<12?Math.sin(i*7.3+after*18)*11:0));
      c.stroke();
      for(let j=0;j<3;j++){
        c.globalAlpha=1-after;c.strokeStyle="#7afaff";c.lineWidth=3;
        c.beginPath();c.arc(0,0,hit.radius!*Math.max(0,after*1.8-j*.22),0,7);c.stroke();
      }
    }else detonate(c,hit.radius!,after,low,dim);
    if(hit.kind==="titan"){
      c.fillStyle="#ff6934";c.globalAlpha=.45*(1-after);
      c.fillRect(-6,-600,12,600);
    }
  }else if(!voided && after){
    for(let i=0;i<(low?8:21);i++){
      c.save();c.rotate(i*2.4);c.globalAlpha=1-after;
      c.fillStyle=i%2?color:"#fff2bd";
      c.fillRect(8+Math.sqrt(after)*(26+i%6*14),-1,15*(1-after),2.5);
      c.restore();
    }
  }
  if(head && lead>.7){
    c.globalAlpha=1-after;c.lineWidth=1.4;
    const r=13+(1-lead)*85+after*16;
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2);c.beginPath();c.arc(0,0,r,.2,1.35);c.stroke();
      c.fillRect(r-3,-.7,8,1.4);
    }
  }
  c.restore();c.restore();
  c.save();
  const bar=Math.min(54,h*.115);
  c.fillStyle="#070919f2";c.fillRect(0,0,w,bar);c.fillRect(0,h-bar,w,bar);
  c.font="bold "+Math.min(14,w/32)+"px system-ui";c.textBaseline="middle";c.textAlign="left";
  c.fillStyle=color;c.fillText("◉  IMPACT REPLAY",18,bar/2);
  c.textAlign="right";c.fillStyle="white";c.fillText("TAP / SPACE  •  SKIP",w-64,bar/2);
  c.fillStyle="#080c20e8";
  const plate=Math.min(w-10,Math.max(200,title(hit).length*16));
  c.fillRect((w-plate)/2,h-bar-44,plate,40);
  c.textAlign="center";c.fillStyle=color;c.font="900 "+Math.min(24,w/21)+"px system-ui";
  c.fillText(title(hit),w/2,h-bar-24,plate-12);
  const source=hit.g===undefined?"":guns[hit.g]+"   /   ";
  c.fillStyle="white";c.font="bold 14px system-ui";
  c.fillText(source+credit,w/2,h-bar/2,w-24);
  c.fillStyle=color;c.fillRect(0,h-bar,w*clamp(ms/1830),2);
  c.restore();
  return true;
}
export function skipFilm(){
  if(!clip)return false;
  clip=undefined;return true;
}
