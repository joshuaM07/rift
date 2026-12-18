import {Mode} from "./modes.ts";
import {lava,train,stormWind,ringSize} from "./frontiers.ts";
import type {Flag} from "./rules.ts";
type C=CanvasRenderingContext2D;
const colors=[
 ["#1a092b","#a53142","#ffb440","#7e2136","#50162d","#270e24"],
 ["#08092e","#432377","#ff588e","#582e78","#22184d","#0d1133"],
 ["#091939","#136b91","#bafffe","#5e92ba","#254e75","#102443"]
];
const hash=(n:number)=>Math.abs(Math.sin(n*141.17+17)*839)%1;
export const skies=colors.map((pal,k)=>(c:C,x:number,y:number,w:number,h:number,t:number,low:boolean)=>{
 c.save();
 const g=c.createLinearGradient(0,0,0,h);pal.slice(0,3).forEach((v,i)=>g.addColorStop(i*.44,v));
 c.fillStyle=g;c.fillRect(0,0,w,h);
 const sx=w*.76-x*.013,sy=h*.28-y*.02;
 const glow=c.createRadialGradient(sx,sy,0,sx,sy,175);
 glow.addColorStop(0,pal[2]);glow.addColorStop(1,pal[2]+"00");
 c.fillStyle=glow;c.fillRect(sx-175,sy-175,350,350);
 c.fillStyle=k===2?"#e1ffff":"#ffdc96";c.beginPath();c.arc(sx,sy,49,0,7);c.fill();
 for(let d=0;d<3;d++){
   const step=k===1?84+d*22:355+d*72;
   const scroll=x*[.045,.13,.26][d],base=h*(.64+.17*d)-y*(.023+d*.012);
   for(let i=Math.floor(scroll/step)-1;i*step-scroll<w;i++){
     const u=i*step-scroll,v=base-(.12+hash(i+d*7)*.34)*h;
     c.fillStyle=pal[3+d];
     if(k===1){
       c.fillRect(u,v,step+1,h-v);c.fillRect(u+17,v-21,step*.46,22);c.fillRect(u+24,v-64,2,52);
       c.fillStyle="#05052255";c.fillRect(u,v,step*.32,h-v);
       c.fillStyle=i%2?"#ff418f":"#54f6ff";c.fillRect(u+24,v-65,3,4);c.fillRect(u+5,v+4,step*.58,3);
       if(!low)for(let j=0;j<14;j++)if(hash(j+i)>.26)c.fillRect(u+step*.45,v+14+j*12,step*.38,3);
     }else{
       const peak=u+step*.5;
       c.beginPath();c.moveTo(u-60,base);c.lineTo(peak-22,v);c.lineTo(peak+20,v);c.lineTo(u+step+60,base);c.lineTo(u+step+60,h);c.lineTo(u-60,h);c.fill();
       c.fillStyle=k?"#caffffaf":"#ff6729";c.beginPath();c.moveTo(peak-22,v);c.lineTo(peak+20,v);
       c.lineTo(peak+83,v+(base-v)*.32);c.lineTo(peak+23,v+19);c.lineTo(peak-14,v+(base-v)*.58);c.lineTo(peak+6,v+15);c.lineTo(peak-52,v+33);c.fill();
     }
   }
 }
 if(y>1600){c.fillStyle="rgba(6,5,25,"+Math.min(.86,(y-1600)/1450)+")";c.fillRect(0,0,w,h)}
 if(k!==1){
   const wind=k===2?stormWind(t/50):0;
   c.fillStyle=k?"#e4ffffbd":"#ffb343cc";
   for(let i=0;i<(low?28:wind?180:80);i++){
     const u=((hash(i)*w+t*(wind*.57+.02)-x*.33)%w+w)%w,v=((hash(i+55)*h+t*(k?.12:-.06)-y*.31)%h+h)%h;
     c.fillRect(u,v,wind?14:2,2);
   }
 }
 c.restore();
});
export function field(c:C,a:number,m:number,t:number,flags:Flag[],x:number,w:number){
 c.save();
 if(a===2){
   const v=lava(t),g=c.createLinearGradient(0,v,0,v+140);
   g.addColorStop(0,"#fff495");g.addColorStop(.1,"#ff7021");g.addColorStop(1,"#b00b26b8");
   c.fillStyle=g;c.fillRect(x-w,v,w*2,4608-v);
   for(let i=Math.floor((x-w)/44);i*44<x+w;i++)c.fillRect(i*44,v-5+4*Math.sin(i+t*.2),45,9);
 }
 if(a===3){
   c.fillStyle="#7baecf";c.fillRect(0,2402,11520,6);
   const u=train(t);c.translate(u,2360);
   c.fillStyle="#152342";c.fillRect(-645,-39,660,80);
   c.fillStyle="#f43288";c.fillRect(-645,16,660,7);
   c.fillStyle="#8affff";for(let i=1;i<21;i++)c.fillRect(-i*32,-30,24,31);
   c.fillStyle="#ffee85";c.fillRect(9,-13,10,23);c.translate(-u,-2360);
 }
 for(const [i,f] of flags.entries()){
   c.fillStyle=i?"#ff566c":"#53ffef";c.strokeStyle=c.fillStyle;c.lineWidth=4;
   c.beginPath();c.arc(f.home.x,f.home.y,78,0,7);c.stroke();
   c.fillRect(f.x,f.y-87,4,63);c.fillRect(f.x,f.y-87,47,27);
 }
 if(m===Mode.LastStanding){
   c.beginPath();c.rect(0,0,11520,4608);c.moveTo(5760+ringSize(t),2304);c.arc(5760,2304,ringSize(t),0,7);
   c.fillStyle="#fc16494f";c.fill("evenodd");c.lineWidth=9;c.strokeStyle="#ff5274";c.stroke();
 }
 c.restore();
}
