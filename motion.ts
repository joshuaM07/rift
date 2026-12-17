import type { Pilot } from "./game.ts";

export function poseCycle(p:Pilot,t:number,ground:boolean,age:number,motion:boolean) {
  const rest=ground && Math.abs(p.v)<0.6 && !p.jet && age>650;
  const phase=t*(p.h<30?0.004:0.0022)+p.id*1.73;
  const breath=motion && rest ? Math.sin(phase)*(p.h<30?1.65:1.15) : 0;
  const beat=(t+p.id*1381)%8400;
  const glance=motion && rest && beat<1650 ? Math.sin(beat*Math.PI/1650)**2 : 0;
  const cycle=[0,750,600,1200,900,900][p.g];
  const pump=motion && cycle && age>125 && age<cycle ?
    Math.sin(Math.PI*(age-125)/(cycle-125))**2 : 0;
  return {breath,glance,pump};
}

// Equal length upper and lower arm, with a soft extension at maximum reach.
export function elbow(x:number,y:number,u:number,v:number) {
  const dx=u-x,dy=v-y,len=Math.max(.01,Math.hypot(dx,dy));
  const bend=Math.sqrt(Math.max(0,12*12-len*len/4))/len;
  return {x:(u+x)/2-dy*bend,y:(v+y)/2+dx*bend};
}
export const links=[[0,1,21],[1,2,19],[1,3,19],[1,4,16],[1,5,16],[4,5,13]];
export function tumble(p:Pilot,t:number,dir:number) {
  const speed=dir*5+Math.max(-5,Math.min(5,p.v*.35));
  const lift=-6+Math.max(-5,Math.min(1,p.w*.32));
  const joints=[[0,-10], [0,10], [-17,4],[17,4],[-8,21],[8,21],[18,4]]
    .map(([x,y],i)=>{
      const vx=i===6?-dir*6:speed-dir*y*.23;
      const vy=i===6?-11:lift+dir*x*.21;
      return {wall:0,floor:0,x:p.x+x,y:p.y+y,oldX:p.x+x-vx,oldY:p.y+y-vy};
    });
  return {p:{...p},t,last:t,joints,dir,spin:p.a};
}
export type Fall=ReturnType<typeof tumble>;
export function stepFall(body:Fall,t:number,solid:(x:number,y:number)=>boolean) {
  const pts=body.joints;
  const dt=1000/60;
  body.last=Math.max(t-6*dt,body.last);
  while(body.last+dt<=t){
    body.last+=dt;
    for(const j of pts){
      const vx=(j.x-j.oldX)*.993,vy=(j.y-j.oldY)*.993+.51;
      j.wall=j.floor=0;
      j.oldX=j.x;j.oldY=j.y;
      j.x+=vx;j.y+=vy;
    }
    for(let iter=0;iter<4;iter++){
      for(const [a,b,r] of links){
        const m=pts[a],n=pts[b],dx=n.x-m.x,dy=n.y-m.y;
        const factor=(1-r/Math.max(.01,Math.hypot(dx,dy)))*.5;
        m.x+=dx*factor;m.y+=dy*factor;
        n.x-=dx*factor;n.y-=dy*factor;
      }
      for(let i=0;i<pts.length;i++){
        const j=pts[i],r=i===0?16:5;
        const dx=j.x-j.oldX,dy=j.y-j.oldY;
        if(solid(j.x+Math.sign(dx)*r,j.oldY)){
          j.x=j.oldX;j.wall=dx;
        }
        if(solid(j.x,j.y+Math.sign(dy)*r)){
          j.y=j.oldY;j.floor=dy;
        }
      }
    }
    // Keep the last valid position fixed until all bone constraints are solved.
    for(const j of pts){
      if(j.wall) j.oldX=j.x+j.wall*.22;
      if(j.floor){
        j.oldY=j.y+j.floor*.23;
        j.oldX+=(j.x-j.oldX)*.32;
      }
    }
    const gun=pts[6];
    body.spin+=body.dir*Math.min(.32,Math.hypot(gun.x-gun.oldX,gun.y-gun.oldY)*.04);
  }
}
