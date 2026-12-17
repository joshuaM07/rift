import {drums,type Hazard} from "./arsenal.ts";
import {glow} from "./impact.ts";
type C=CanvasRenderingContext2D;
const tau=2*Math.PI;
function disc(c:C,r:number,fill:string,edge:string){
  c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=fill;c.fill();
  c.strokeStyle=edge;c.lineWidth=2;c.stroke();
}
function text(c:C,s:string,color:string,y:number){
  c.fillStyle="#11102edb";c.fillRect(-53,y-13,106,18);
  c.font="900 11px system-ui";c.fillStyle=color;c.textAlign="center";c.fillText(s,0,y);
}
export function gearArt(c:C,arena:number,broken:number,objects:Hazard[],tick:number,t:number,
  cx:number,cy:number,w:number,h:number,low:boolean,echo:(e:Hazard)=>void){
  const near=(x:number,y:number)=>Math.abs(x-cx)<w/2+220 && Math.abs(y-cy)<h/2+220;
  drums[arena].forEach(([x,y],i)=>{
    if((broken&(1<<i))|| !near(x,y))return;
    c.save();c.translate(x,y);
    c.fillStyle="#171329";c.fillRect(-15,-19,30,38);
    c.fillStyle="#ed4350";c.fillRect(-12,-17,24,33);
    c.fillStyle="#9b223f";c.fillRect(6,-17,6,33);
    c.fillStyle="#ffbd56";c.fillRect(-10,-17,4,33);
    for(const j of [-14,10]){c.fillStyle="#261630";c.fillRect(-15,j,30,5);c.fillStyle="#889fac";c.fillRect(-13,j,25,2)}
    c.rotate(.785);c.fillStyle="#ffdd53";c.fillRect(-6,-6,12,12);
    c.rotate(-.785);c.fillStyle="#292038";c.font="900 11px system-ui";c.textAlign="center";c.fillText("!",0,4);
    c.restore();
  });
  for(const o of objects){
    if(!near(o.x,o.y))continue;
    if(o.kind==="echo"){echo(o);continue}
    c.save();c.translate(o.x,o.y);
    const left=o.end-tick;
    if(o.kind==="rock"){
      c.rotate(left*.21);c.fillStyle="#17102a";c.fillRect(-24,-14,48,28);
      c.fillStyle=arena?"#7484af":"#855662";c.fillRect(-21,-11,42,21);
      c.fillStyle=arena?"#58caff":"#a7e859";c.fillRect(-21,-11,42,6);
    }else if(o.kind==="flame"){
      c.rotate(o.arg*.01);
      for(let j=0;j<(low?5:14);j++){
        c.save();const f=(t*.004+j*.219)%1;
        c.translate(25+f*148,Math.sin(j*32+t*.013)*f*52);
        c.rotate(Math.cos(j)*.33);c.scale(1.9,1);
        disc(c,6+f*11,f<.38?"#fffec1":"#ff7620d9","#ff433f83");c.restore();
      }
    }else if(o.kind==="bomb"||o.kind==="drum"){
      disc(c,12,"#291028","#ff5547");disc(c,6+Math.cos(t*.04)*2,"#ffb931","#fffec1");
      text(c,(left/20).toFixed(1)+" s","#ffdc73",-21);
    }else if(o.kind==="prize"){
      c.translate(0,Math.sin(t*.004)*7);
      glow(c,0,0,95,"#ffcb37b0");text(c,"STARFALL","#ffe559",-32);
      for(let i=0;i<8;i++){c.rotate(tau/8);c.fillStyle="#ffdb57";c.fillRect(-3,5,6,i%2?10:18)}
      disc(c,10,"white","#ffc04d");
    }else{
      const slow=o.kind==="slow",strike=o.kind==="strike";
      const r=slow?185:strike?94:96,col=slow?"#60dcff":strike?"#ff6459":"#a1ff4d";
      disc(c,r,col+"28",col);
      c.save();c.rotate(t*.002);c.setLineDash([10,8]);disc(c,r-8,"transparent",col);c.restore();
      if(strike){
        c.fillStyle="#ff603e77";c.fillRect(-5,-850,10,850);
        disc(c,Math.min(r,left*3),"#ff723629","#ffca62");
      }
      if(!low && !strike)for(let i=0;i<14;i++){
        const a=i*2.4+t*.001,d=r*(.4+i/24);c.fillStyle=col;
        c.fillRect(Math.cos(a)*d,Math.sin(a)*d,3,3);
      }
      text(c,slow?"TIME FIELD":strike?"STRIKE "+(left/20).toFixed(1):"TOXIC SPORES",col,-r-9);
    }
    c.restore();
  }
}
export function trace(c:C,k:number,x:number,y:number,u:number){
  const color=["#86ffe6","#ff8331","#ff8c4b","#ffe453","#8cfaff","#ff6127","#fff467","#ffb85b","#8afcff"][k];
  c.rotate(Math.atan2(y,x));
  const len=Math.hypot(x,y);
  c.strokeStyle=color;c.lineCap="round";
  if(k>=7){
    const reach=(k===7?52:75)*Math.sin(Math.min(1,u*1.5)*Math.PI);
    c.rotate((u-.4)*.42);
    c.lineWidth=16;c.strokeStyle="#191431";c.beginPath();c.moveTo(4,5);c.lineTo(reach,0);c.stroke();
    c.lineWidth=9;c.strokeStyle=color;c.stroke();
    c.translate(reach,0);c.fillStyle="#17122c";c.fillRect(-6,-13,20,k===7?24:32);
    c.fillStyle=color;c.fillRect(-3,-10,14,k===7?16:22);
    return;
  }
  c.beginPath();c.moveTo(0,0);
  if(k===4)for(let n=1;n<14;n++)c.lineTo(n*len/14,Math.sin(n*4+u*24)*12);
  c.lineTo(len,0);
  c.lineWidth=k>=5?40:6;c.stroke();c.lineWidth=k>=5?17:2;
  c.strokeStyle=k===0?"#201a40":"#fffee2";c.stroke();
  if(k===0){
    c.translate(len,0);c.beginPath();c.arc(0,0,12,-2,2);c.lineWidth=5;c.strokeStyle=color;c.stroke();
  }
}
