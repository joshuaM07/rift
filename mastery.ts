import type {Impact} from "./finish.ts";
const key="rift-weapon-ranks";
const ranks=[5,15,30];
const styles=["Stock","Copper","Frost","Solar"];
const trims=["","#f79958","#8bfaff","#ffdc47"];
const counts=Array(7).fill(0) as number[];
try {
  const saved=JSON.parse(localStorage.getItem(key)||"[]");
  counts.forEach((_,i)=>{if(Number.isSafeInteger(saved[i]) && saved[i]>=0) counts[i]=saved[i]});
}catch{}
const level=(i:number)=>ranks.filter(n=>counts[i]>=n).length;
export function trim(g:number){return trims[level(g)]}
export function creditWeapon(hit:Impact,id:number){
  if(hit.owner!==id || hit.g===undefined)return "";
  if(hit.kind==="head")counts[6]++;
  const n=++counts[hit.g];
  try{localStorage.setItem(key,JSON.stringify(counts))}catch{}
  return ranks.includes(n)?styles[level(hit.g)]:"";
}
export function masteryPanel(dialog:HTMLElement,guns:string[]){
  const title=document.createElement("small");
  title.textContent="WEAPON MASTERY   /   "+counts[6]+" LETHAL HEADSHOTS";
  dialog.append(title);
  guns.forEach((gun,i)=>{
    const row=document.createElement("p"),rank=level(i);
    row.textContent=gun+"  ·  "+styles[rank]+"  ·  "+counts[i]+(rank<3?" / "+ranks[rank]:"")+" KOs";
    row.style.color=trim(i)||"#babed9";
    dialog.append(row);
  });
}
