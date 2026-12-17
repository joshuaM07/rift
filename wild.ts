
import type { Titan } from "./chaos.ts";
import { glow } from "./impact.ts";
import { titans } from "./chaos.ts";
type C = CanvasRenderingContext2D;
const tau = 2*Math.PI;
function face(c:C, ink:string,...p:number[]) {
  c.fillStyle=ink;
  c.beginPath();
  for(let i=0;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
  c.closePath();
  c.fill();
}
function orb(c:C,x:number,y:number,r:number,color:string){
  c.fillStyle=color;
  c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
}

// Mid-distance wildlife travels more slowly than the collision plane.
export function wildlife(c:C,x:number,y:number,w:number,h:number,time:number,arena:number,storm:number) {
  const t=time/1000;
  const deep=y>1550;
  const color=storm?["","#65edff","#e3a5ff","#afffa1"][storm]:
    arena?"#8affee":deep?"#69fdef":x>9100?"#e9faff":x>3700?"#ffd376":"#aaffa0";
  c.save();
  c.translate(x*.29,y*.28);
  c.globalAlpha=0.72;
  const left=x*.71-w/2;
  for(let n=Math.floor(left/510)-1;n<=Math.ceil((left+w)/510);n++){
    const px=n*510+Math.sin(n*23)*112;
    const py=y*.72+Math.sin(n*7.3)*h*.32;
    c.save();
    c.translate(px,py);
    if(arena){
      // Industrial beacons with moving searchlights and exposed rotary joints.
      const scale=.65+.3*Math.cos(n*8);
      c.scale(scale,scale);
      face(c,"#0b1636",-22,340,-16,0,14,-40,22,340);
      for(let j=0;j<5;j++) face(c,"#6665ac",-14,42+j*55,14,26+j*55,14,36+j*55,-14,52+j*55);
      c.rotate(Math.sin(t*.66+n)*1.1);
      const beam=c.createLinearGradient(0,-36,0,-315);
      beam.addColorStop(0,"#93edff70");beam.addColorStop(1,"#93edff00");
      c.fillStyle=beam;c.beginPath();c.moveTo(-10,-28);c.lineTo(-92,-315);c.lineTo(92,-315);c.lineTo(10,-28);c.fill();
      face(c,"#141a40",-24,-33,24,-33,17,12,-17,12);
      face(c,color,-19,-30,19,-30,13,-23,-13,-23);
      orb(c,0,0,16,"#7977bb");orb(c,0,0,9,"#1e2654");
      orb(c,0,0,4,color);
    } else if(deep){
      // Floating siphonophores with independently flexing tendrils.
      c.translate(0,Math.sin(t+n)*45);
      const size=.65+.32*Math.sin(n*97)+.08*Math.cos(t*3+n);
      c.scale(size,size);
      glow(c,0,0,96,"#20f3ff55");
      for(let j=-3;j<=3;j++){
        c.beginPath();c.moveTo(j*8,0);
        for(let i=1;i<=9;i++) c.lineTo(j*8+Math.sin(t*2+i*.75+j)*i*1.3,i*(12-Math.abs(j)*1.45));
        c.strokeStyle=j%2?color:"#a890ff";c.lineWidth=2;c.stroke();
      }
      c.fillStyle="#4f65a9";c.beginPath();c.ellipse(0,0,44,35,0,Math.PI,tau);c.fill();
      for(let j=-3;j<=3;j++)orb(c,j*12,-2,7,j%2?"#8f99fc":color);
      face(c,"#a0ffffaa",-35,-14,-18,-29,3,-31,-19,-24);
    } else {
      // Wind bends the outer vanes of a fan, mineral spire or desert sail.
      c.translate(0,110);
      face(c,"#193958",-56,200,-8,-30,22,-25,75,200);
      for(let k=-3;k<=3;k++){
        c.save();c.rotate(.48*k+.08*Math.sin(t*1.7+k+n));
        const r=95+Math.cos(n*15+k)*29;
        face(c,"#173653",-6,9,-24,-60,0,-r,13,-43,5,0);
        face(c,color,-19,-59,0,-r,1,-r*.75,-5,-20);
        c.restore();
      }
    }
    c.restore();
  }
  c.restore();
}

export function titanArt(c:C,b:Titan,arena:number,t:number,tick:number,low:boolean) {
  const enraged=b.hp<=b.max/2;
  const ink="#120e2a",hot=enraged?"#ff643a":arena===2?"#ffbe42":arena===3?"#ff49c1":arena?"#68f7ff":"#ff5ead";
  const metal=arena===2?"#bf392a":arena===4?"#81dfff":arena?"#6178d5":"#7e49b4";
  const dt=t/1000;
  for(const m of b.marks){
    c.save();c.translate(m.x,m.y);
    if(arena){
      c.fillStyle="#ff463933";c.fillRect(-55,-390,110,780);
      c.strokeStyle="#ff865f";c.lineWidth=3;c.strokeRect(-55,-390,110,780);
      c.fillStyle="#fff19e";c.fillRect(-2,-390,4,780);
    }else orb(c,0,0,104,"#ff372630");
    c.strokeStyle="#ff7753";c.lineWidth=3;
    c.beginPath();c.arc(0,0,104,0,tau);c.stroke();
    c.strokeStyle="#ffefa4";c.lineWidth=6;
    c.beginPath();c.arc(0,0,99,-Math.PI/2,tau*(1-(b.next-tick)/32)-Math.PI/2);c.stroke();
    for(let i=0;i<4;i++){c.rotate(Math.PI/2);face(c,"#ffefba",-9,-93,9,-93,0,-76)}
    c.restore();
  }
  c.save();c.translate(b.x,b.y);
  if(!low)glow(c,0,0,145,enraged?"#ff411caa":"#9d29ff9e");
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    if(arena>=2){
      const reach=arena===4?125:arena===3?80:102;
      face(c,ink,22,-32,reach,-111,76,-13,35,24);
      face(c,hot,37,-30,reach-9,-95,69,-17,35,11);
    }
    if(arena&&arena!==2){
      c.rotate(.16*Math.cos(dt*3));
      for(let j=0;j<3;j++){
        const x=48+j*19;
        face(c,ink,x,-55,x+24,-75+j*12,x+40,-20,x+15,52,x,31);
        face(c,metal,x+5,-51,x+21,-64+j*12,x+34,-21,x+12,29);
        face(c,hot,x+12,-46,x+19,-52+j*12,x+27,-21,x+15,-31);
      }
    }else{
      for(let j=0;j<5;j++){
        c.save();c.rotate(-1.17+j*.55+Math.sin(dt*2+j)*.11);
        const tip=115+Math.sin(dt*3+j)*12;
        face(c,ink,23,-17,85,-33,tip,0,69,20,24,15);
        face(c,metal,33,-11,84,-26,tip-9,-1,68,12);
        face(c,hot,62,-10,84,-24,tip-12,-2,80,-12);
        c.restore();
      }
    }
    c.restore();
  }
  orb(c,0,0,57,ink);
  c.save();c.rotate(dt*(enraged?1.7:.75));
  for(let i=0;i<10;i++){
    c.rotate(tau/10);
    face(c,metal,-16,-52,16,-52,9,-34,-11,-34);
    face(c,hot,-13,-50,12,-50,8,-46,-9,-46);
  }
  c.restore();
  const lid=b.marks.length?31:19+Math.sin(dt*4)*4;
  face(c,tick-b.hit<3?"#fff":hot,-39,0,0,-lid,39,0,0,lid);
  orb(c,0,0,16,ink);orb(c,0,0,9,"#ffef93");orb(c,-3,-3,4,"white");
  c.translate(0,-130);
  c.fillStyle=ink;c.fillRect(-87,-18,174,30);
  c.fillStyle=hot;c.fillRect(-82,2,164*b.hp/b.max,5);
  c.textAlign="center";c.font="900 12px system-ui";c.fillStyle="#fff";
  c.fillText((enraged?"RAGE • ":"")+titans[arena].toUpperCase(),0,-3);
  c.restore();
}
