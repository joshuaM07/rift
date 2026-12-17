// Project known vacancies in time order. A player on cooldown does not block
// an eligible pilot. Unclaimed vacancies become bots, available for substitution.
export function deployment(waits:number[],gaps:number[][],bots:number,index:number){
  if(index<0||index>=waits.length)return null;
  const times=[...new Set([0,...waits,...gaps.map(g=>g[1])])].sort((a,b)=>a-b);
  const placed=new Set<number>();
  for(const time of times){
    bots+=gaps.filter(g=>g[1]===time).length;
    for(let i=0;i<waits.length&&bots>0;i++){
      if(placed.has(i)||waits[i]>time)continue;
      if(i===index)return time;
      placed.add(i);bots--;
    }
  }
  return null;
}
