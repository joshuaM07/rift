
// Each pair is the top of a safe landing. Ordered west to east, then underground.
export const maps=["Frontier","Eclipse Station","Inferno Depths","Neon District","Frozen Wasteland"];
export const sites:number[][][]=[[],[],
 [[360,860],[1510,1320],[2360,640],[3420,1150],[4360,1940],[5250,980],[6190,450],[7220,1380],[8080,880],[9400,1420],[10880,710],[940,2940],[2940,2520],[5430,3270],[7810,2680],[10460,3070]],
 [[420,1530],[1400,730],[2390,1110],[3300,420],[4310,910],[5320,1560],[6350,660],[7250,1260],[8390,450],[9460,1090],[10900,770],[1110,2810],[3630,3210],[5980,2700],[8590,3370],[10360,2630]],
 [[360,1080],[1350,770],[2580,1460],[3390,870],[4680,1190],[5490,670],[6860,1590],[7590,910],[8570,1380],[9730,720],[10950,1280],[1030,3470],[2880,2980],[5260,3500],[7900,3110],[10550,3610]]];
for(const row of sites)for(const point of row)point[1]-=point[1]%4;
export const caches=sites.map(row=>[12,14].flatMap(i=>row[i]?[{x:row[i][0]+360,y:row[i][1]+270}]:[]));
export const portals=sites.map(row=>[0,15,10,11].flatMap(i=>row[i]?[{x:row[i][0],y:row[i][1]-60}]:[]));
export const liftsByMap=[[],[],[[1980,390,3470],[6740,540,3580],[9920,530,3350]],[[880,380,3580],[4800,390,3500],[9900,410,3690]],[[1920,390,3930],[6100,440,3910],[9140,520,3850]]];
export const nodes=sites.map(row=>[1,4,7,9,13].flatMap(i=>row[i]?[0,1,2].map(j=>({x:row[i][0]-115+85*j,y:row[i][1]-136})):[]));
export function stock(arena:number){
 const row=sites[arena];
 const loot=row.flatMap(([x,y],i)=>i===0||i===10||i===12||i===14?[]:
   [{x:x+90,y:y-38,g:i%3===0?6:1+Math.floor(Math.random()*3),wait:0}]);
 loot.push({...caches[arena][Math.floor(Math.random()*2)],g:Math.random()<.5?4:5,wait:0});
 return loot;
}
export function safes(arena:number){
 return [12,14].map(i=>{const [x,y]=sites[arena][i];return {x,y:y-48,owner:0,step:0,until:0,ready:0,code:""}});
}
type Box=(x:number,y:number,w:number,h:number,v?:number)=>void;
type Line=(r:number,...points:number[])=>void;
export function sculpt(a:number,box:Box,oval:Box,ridge:Line,cut:Line){
 const row=sites[a];
 if(a===2){
   // A broken volcanic caldera with spiralling side galleries.
   box(0,1930,11520,2680);
   for(const [x,y] of [row[0],row[2],row[5],row[6],row[8],row[10]]){
     ridge(138,x-420,2050,x-80,y+210,x,y+125,x+310,y+580);
     cut(82,x-420,y+480,x+230,y+270,x+620,y+470);
   }
   cut(215,80,2750,1100,2830,1960,2390,3050,2410,4470,3280,5650,3100,7230,2330,8180,2580,9370,3260,11400,2820);
   cut(144,3100,1510,3590,2480,4630,2050,5150,1210);
   cut(110,8100,1870,8980,2620,10100,1920);
   for(const x of [1180,3910,5690,7240,10640])cut(109,x,3890,x+250,2910,x-220,1490);
   for(const [x,y] of [[950,1850],[3880,780],[7430,1960],[10050,1060]])oval(x,y,232,77);
 }else if(a===3){
   // Office shafts, cut-through storeys and suspended rail beds.
   for(const [i,[x,y]] of row.slice(0,11).entries()){
     const w=i%2?470:640;
     box(x-w/2,y,w,2170-y);
     for(let floor=y+90;floor<2010;floor+=310){
       box(x-w/2-12,floor,w+24,231,0);
       box(x+(i%2?-148:80),floor,70,231);
       box(x-46,floor+211,92,120,0);
     }
     if(i%3===1)box(x-244,y-190,34,204);
   }
   box(0,2410,11520,45);
   for(const x of [820,2830,4790,6720,9150,11110])box(x,2400,290,90,0);
   for(const [x,y] of row.slice(11)){
     box(x-360,y,720,82);box(x+248,y-250,80,270);
     ridge(34,x-400,y+500,x-150,y+350,x+220,y+350);
   }
   box(0,4110,11520,600);
   for(const x of [470,2660,5640,7700,9900])box(x,3660,990,60);
 }else{
   // Jagged ice shelves, crevasses and a buried military complex.
   box(0,1720,11520,2890);
   for(const [x,y] of row.slice(0,11)){
     ridge(135,x-530,1900,x-130,y+176,x+92,y+119,x+455,1800);
     cut(92,x-460,y+415,x+420,y+320);
   }
   for(const [x,y] of row.slice(11)){
     box(x-650,y-380,1270,495,0);box(x-260,y-200,430,43);
     cut(107,x-510,y-270,x+295,2330,x+560,1440);
   }
   cut(154,30,3210,1080,3350,2870,2830,4020,3690,5390,3320,7860,2970,10300,3460,11400,3220);
   cut(113,200,2260,3220,2560,5910,2110,8120,2630,11300,1980);
   for(const x of [1630,3860,6390,8800])box(x,1810,104,880,0);
 }
 for(const [x,top,bottom] of liftsByMap[a])box(x-100,top,200,bottom-top,0);
 for(const [x,y] of row){
   box(x-200,y-232,400,232,0);
   box(x-187,y,374,58);
 }
 for(const {x,y} of caches[a]){
   cut(68,x-340,y-90,x-130,y);
   oval(x,y,139,130,1);oval(x,y,91,79,0);
 }
}
export function sector(a:number,x:number,y:number){
 const names=[["CINDER RIM","CALDERA","ASH SPIRES","MAGMA VEINS"],["WEST STACK","SKYLINE","THE EXCHANGE","UNDERCITY"],["FJORD","ICE DIVIDE","WHITE CAP","BUNKER 09"]];
 return names[a-2][y>2100?3:x<3800?0:x<7650?1:2];
}
export const lava=(t:number)=>3980-Math.min(1130,t*.28)+100*Math.cos(t/190);
export const train=(t:number)=>(t*31)%13100-820;
export const stormWind=(t:number)=>t%480>=340?(Math.floor(t/480)%2?1:-1):0;
export const ringSize=(t:number)=>Math.max(110,6100-t*1.85);
