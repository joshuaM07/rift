export type Cause="pet"|"punch"|"kick"|"bank"|"arc"|"fire"|"sticky"|"orbit"|"barrel"|"debris"|"shot"|"head"|"blast"|"chain"|"coil"|"titan"|"void";
export type Impact={kind:Cause;x:number;y:number;g?:number;fromX?:number;fromY?:number;
  uid?:number;bounce?:number;radius?:number;owner?:number};
export const titles:Record<Cause,string>={
  pet:"BEAST STRIKE",punch:"KNOCKOUT",kick:"FLYING KICK",bank:"RICOCHET RIFLE",arc:"CHAIN LIGHTNING",fire:"INCINERATED",sticky:"STUCK",orbit:"ORBITAL STRIKE",barrel:"FUEL BLAST",debris:"CRUSHED",
  shot:"DIRECT HIT",head:"HEADSHOT",blast:"BLAST ZONE",chain:"CHAIN REACTION",
  coil:"OVERLOADED",titan:"TITAN STRIKE",void:"LOST TO THE VOID"
};
export function title(hit:Impact){
  return (hit.bounce?"REFLECTED • ":"")+
    (hit.g===5?"IMPLOSION":hit.g===4?"SUPERNOVA":titles[hit.kind]);
}
export function contactHit(targetY:number,x:number,y:number,g:number,fromX:number,fromY:number,
  uid?:number,bounce?:number):Impact{
  return {kind:y<=targetY-10?"head":"shot",g,x,y,fromX,fromY,uid,bounce};
}
