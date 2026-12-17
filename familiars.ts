import type {Pilot} from "./game.ts";
import type {Titan} from "./chaos.ts";
import {hues} from "./soul.ts";
type C=CanvasRenderingContext2D;
function shape(c:C,color:string,...v:number[]){
 c.beginPath();c.moveTo(v[0],v[1]);
 for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
 c.closePath();c.fillStyle=color;c.fill()
}
function halo(c:C,x:number,y:number,r:number,color:string){
 c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
}
export function familiar(c:C,p:Pilot,t:number,tick:number){
 const side=Math.cos(p.a)<0?-1:1,flap=Math.sin(t*.014+p.id),phase=t*.004+p.id;
 const fused=p.fusion>tick,dragon=p.dragon>tick;
 const col=fused?"#ffd65a":hues[p.pet],ink="#110e2c",r=p.rank;
 c.save();c.translate(p.x,p.y);
 if(p.asc>tick||p.morph>tick||p.guard>tick){
   const tint=p.asc>tick?"#ffdc58":p.guard>tick?"#6cfffd":"#d672ff";
   halo(c,0,0,36+flap,tint+"8f");
   for(const s of [-1,1]){
     c.save();c.scale(s,1);
     for(let j=0;j<4;j++)shape(c,tint+"a8",14,5+j*5,55-j*4,-46+j*14+flap*5,36,-3+j*6,17,16+j*3);
     c.restore();
   }
 }
 c.scale(side,1);c.translate(-41+5*Math.sin(phase),-22+Math.cos(phase)*6);
 if(p.nap>tick){c.globalAlpha=.55;c.rotate(1.45)}
 const size=dragon?2.1:fused?1.66:.92+r*.17;c.scale(size,size);
 for(let i=5;i>0;i--){
   const y=Math.sin(phase-i*.66)*5;
   shape(c,i%2?ink:col,-6-i*4,y,-11-i*4,y-3,-16-i*4,y+2,-9-i*4,y+4)
 }
 c.save();c.rotate(flap*.52);
 shape(c,ink,-4,5,-29,-23,-17,-20,-9,-14,3,-2);
 shape(c,col,-6,0,-25,-20,-13,-15,-2,-4);
 if(r>0||dragon)shape(c,col,-5,1,-31,-8,-14,2,-10,5);
 c.restore();
 if(p.pet===3||fused)halo(c,0,0,18,col+"bb");
 if(p.pet===6||r===3)for(let i=0;i<3;i++){
   const a=phase+i*2.094;shape(c,col,20*Math.cos(a),20*Math.sin(a),15*Math.cos(a+.3),15*Math.sin(a+.3),18*Math.cos(a+.55),18*Math.sin(a+.55));
 }
 const ear=[14,8,17,6,11,18,5,20][p.pet]+r;
 shape(c,ink,-14,-4,-12,-ear,-3,-10,5,-11,10,-ear,13,-4,17,4,7,12,-9,10,-15,4);
 shape(c,col,-12,-5,-10,5,-3,9,9,7,14,3,9,-7,5,-5,-4,-8,-11,-ear+3);
 shape(c,ink,-4,-4,12,-2,13,3,3,5,-5,2);
 shape(c,"#fff",3,-1,10,0,5,3,3,2);
 shape(c,"#ffffffba",-8,-5,-3,-6,3,-4,-6,-3);
 if(r>=2||dragon)shape(c,"#ffe888",-5,-11,-8,-18,-1,-15,2,-21,6,-14,11,-16,7,-9);
 if(p.pet===5||p.pet===4)shape(c,"#fff",5,7,8,13,10,6);
 c.restore();
}
export function corrupted(c:C,b:Titan,t:number){
 const pulse=Math.sin(t*.006);
 c.save();
 for(const m of b.marks){halo(c,m.x,m.y,125,"#ff448e");halo(c,m.x,m.y,75+pulse*45,"#ff518c88")}
 c.translate(b.x,b.y);
 const ink="#120b23",pink="#ff4395";
 halo(c,0,0,54+pulse*4,"#ec76ff66");
 for(const s of [-1,1]){
   c.save();c.scale(s,1);
   for(let i=0;i<4;i++){
     const x=86-i*8,y=-66+i*28+pulse*11;
     shape(c,ink,12,-16+i*6,x,y,x-13,y+33,21,33);
     shape(c,i%2?"#6d2ace":"#c040ef",23,-9+i*7,x-5,y+7,x-20,y+29);
   }
   shape(c,ink,4,-40,40,-74,29,-27,40,-10,30,21,8,49,-3,44,-3,-41);
   shape(c,"#6227a4",12,-37,35,-64,23,-27,32,-10,4,-24);
   shape(c,pink,4,-12,31,-19,21,-6,7,-3);
   shape(c,"#fff",10,-10,26,-16,19,-10);
   shape(c,"#a84af4",3,18,28,7,14,34);
   c.restore()
 }
 shape(c,pink,0,6,10,18,0,35,-10,18);shape(c,"#fff",0,10,5,18,0,27,-5,18);
 c.fillStyle=ink;c.fillRect(-83,-95,166,24);c.fillStyle=pink;c.fillRect(-80,-76,160*b.hp/b.max,4);
 c.fillStyle="#fff";c.textAlign="center";c.font="900 12px system-ui";c.fillText("CORRUPTED  •  "+Math.ceil(b.hp),0,-80);
 c.restore()
}
