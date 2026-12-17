// Gameplay bounds shared by prediction, server movement and the environment art.
export function district(arena:number,x:number,y:number){
  if(!arena && x>4310 && x<5120 && y>305 && y<530)return 1;
  if(arena && x>750 && x<1710 && y>210 && y<515)return 2;
  return 0;
}
export function drawDistrict(c:CanvasRenderingContext2D,arena:number,cx:number,cy:number,w:number,h:number,t:number){
  const x=arena?750:4310,y=arena?210:305,width=arena?960:810,height=arena?305:225;
  if(cx+w/2<x-80 || cx-w/2>x+width+80 || cy-h/2>y+height+80)return;
  c.save();c.translate(x,y);
  const tint=arena?"#bc87ff":"#66ffe2";
  const wash=c.createLinearGradient(0,0,0,height);
  wash.addColorStop(0,tint+"5c");wash.addColorStop(.5,tint+"0e");wash.addColorStop(1,tint+"4a");
  c.fillStyle=wash;c.fillRect(0,0,width,height);
  c.strokeStyle=tint;c.lineWidth=2;
  if(arena){
    for(let i=0;i<7;i++){
      c.beginPath();c.ellipse(width/2,height/2,36+64*i,14+19*i,0,0,7);
      c.globalAlpha=.32+.17*Math.sin(t*.002+i);c.stroke();
    }
    for(let i=0;i<28;i++){
      c.fillStyle="#eadcff";c.globalAlpha=.72;
      c.fillRect((i*227)%width,(height-(t*.026+i*51)%height),2,8);
    }
  }else{
    for(let i=0;i<22;i++){
      const u=(t*.25+i*183)%width,v=15+(i*67)%(height-30);
      c.globalAlpha=.5;c.beginPath();c.moveTo(u-34,v);c.lineTo(u,v);
      c.moveTo(u-7,v-5);c.lineTo(u,v);c.lineTo(u-7,v+5);c.stroke();
    }
  }
  c.globalAlpha=1;c.textAlign="center";c.font="900 15px system-ui";
  c.fillStyle="#0b1034";c.fillRect(width/2-96,height-37,192,28);
  c.fillStyle=tint;c.fillText(arena?"ZERO G   /   S TO DIVE":"JETSTREAM   >>>",width/2,height-17);
  c.restore();
}
