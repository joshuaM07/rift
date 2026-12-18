import {Mode} from "./modes.ts";
import {Game,player,type Pilot} from "./game.ts";
import {Brain,botName} from "./bots.ts";
import {beacon} from "./rush.ts";

export const roundTicks=7200, vacancy=100;
type Ticket={pilot:Pilot,online:boolean,eligible:number,grace:number,activity:number};
type Seat={team:number,id:number,ready:number};
export class Hunt{
  clock=0;
  round=1;
  tickets=new Map<number,Ticket>();
  queue:number[]=[];
  seats:Seat[]=Array.from({length:8},(_,i)=>({team:i%2,id:0,ready:0}));
  game:Game;
  nextBot=1000000;
  constructor(g:Game){
    this.game=g;g.mode=Mode.Hunt;g.living=true;g.arena=Math.floor(Math.random()*5);
    g.start(0,1,3);this.fill();
  }
  active(id:number){return this.seats.some(s=>s.id===id)}
  enter(p:Pilot,watch:boolean){
    this.tickets.set(p.id,{pilot:p,online:true,eligible:0,grace:0,activity:this.clock});
    if(!watch)this.enqueue(p.id);
  }
  activity(id:number){
    const t=this.tickets.get(id);
    if(t)t.activity=this.clock;
  }
  enqueue(id:number){
    if(!this.tickets.has(id)||this.active(id)||this.queue.includes(id))return;
    this.queue.push(id);this.fill();
  }
  leave(id:number){
    this.queue=this.queue.filter(n=>n!==id);
    const seat=this.seats.find(s=>s.id===id);
    if(seat)this.drop(seat,true);
  }
  disconnect(id:number){
    const ticket=this.tickets.get(id);
    if(ticket){ticket.online=false;ticket.grace=this.clock+160}
    this.game.inputs.delete(id);
  }
  reconnect(id:number){
    const ticket=this.tickets.get(id);
    if(ticket){ticket.online=true;ticket.grace=0;this.fill()}
  }
  forget(id:number){this.leave(id);this.tickets.delete(id);this.progress.delete(id)}
  private progress=new Map<number,Partial<Pilot>>();
  private drop(s:Seat,penalty:boolean){
    const g=this.game,id=s.id;
    const pilot=g.ps.find(p=>p.id===id);
    if(pilot&&this.tickets.has(id)){
      const {xp,rank,k,deaths,assists,damage,best,bonus,skill,mutGun,mutant,job,trophies,rivalId,losses}=pilot;
      this.progress.set(id,{xp,rank,k,deaths,assists,damage,best,bonus,skill,mutGun,mutant,job,trophies,rivalId,losses});
    }
    g.ps=g.ps.filter(p=>p.id!==id);
    g.inputs.delete(id);g.brains.delete(id);
    for(const v of g.vaults)if(v.owner===id)v.owner=0;
    if(g.mana?.owner===id)g.mana.owner=0;
    s.id=0;s.ready=this.clock+(penalty?vacancy:0);
    const ticket=this.tickets.get(id);
    if(ticket&&penalty)ticket.eligible=s.ready;
  }
  private deploy(s:Seat,id=0){
    const g=this.game,i=this.seats.indexOf(s);
    const template=this.tickets.get(id)?.pilot;
    if(template)this.activity(id);
    const p=template?{...template}:player(this.nextBot++,i===7?"AI Reef":botName(i),i,i%5);
    p.team=s.team;p.job=(p.id+g.arena)%4;
    if(!template){p.bot=true;p.pet=i;p.kit=i%5;g.brains.set(p.id,new Brain())}
    if(template)Object.assign(p,this.progress.get(id));
    s.id=p.id;g.ps.push(p);g.spawn(p);
  }
  fill(){
    const g=this.game;
    // Cooldowns belong to the slot. No new arrival can skip a team's penalty.
    for(const id of [...this.queue]){
      const t=this.tickets.get(id);
      if(!t?.online||t.eligible>this.clock)continue;
      let pool=this.seats.filter(s=>!s.id&&s.ready<=this.clock);
      if(!pool.length)pool=this.seats.filter(s=>s.id>=1000000);
      if(!pool.length)break;
      const balance=g.ps.reduce((n,p)=>p.bot?n:n+(p.team?1:-1),0);
      const preferred=pool.filter(s=>balance>0?s.team===0:balance<0?s.team===1:true);
      if(preferred.length)pool=preferred;
      const s=pool[Math.floor(Math.random()*pool.length)];
      if(s.id)this.drop(s,false);
      this.queue.splice(this.queue.indexOf(id),1);this.deploy(s,id);
    }
    for(const s of this.seats)if(!s.id&&s.ready<=this.clock)this.deploy(s);
  }
  step(){
    const g=this.game;this.clock++;g.step();
    for(const s of this.seats){
      if(!s.id)continue;
      const id=s.id,t=this.tickets.get(id);
      if(g.ps.find(p=>p.id===id)?.dead){
        this.drop(s,true);
        if(t)this.queue.push(id);
      }else if(t&&!t.online&&t.grace<=this.clock)this.leave(id);
      else if(t&&t.online&&this.clock-t.activity>=900){
        this.drop(s,false);g.events.push(["soul",0,0,id,"Idle • Moved to Watch"]);
      }else if(t&&t.online&&this.clock-t.activity===700){
        g.events.push(["soul",0,0,id,"Move or fire • Watch in 10s"]);
      }
    }
    if(g.t%20===0&&!g.titan&&!g.mana){
      const b=beacon(g.t,g.arena);
      const holding=new Set(g.ps.filter(p=>Math.hypot(p.x-b.x,p.y-b.y)<190).map(p=>p.team));
      if(holding.size===1&&g.t%80===0)g.huntScore[[...holding][0]]++;
    }
    const rotate=g.t>=roundTicks;
    if(rotate){
      const [a,b]=g.huntScore;
      this.progress.clear();
      const carry=this.seats.map(s=>s.id);
      g.ps=[];g.arena=(g.arena+1)%5;g.start(0,1,3);g.huntScore=[0,0];this.round++;
      this.seats.forEach((s,i)=>{s.id=0;if(carry[i])this.deploy(s,carry[i])});
      g.events.push(["soul",0,0,0,(a===b?"Draw":a>b?"Wardens win":"Ravagers win")+" • "+a+" – "+b]);
    }
    this.fill();return rotate;
  }
  info(){
    const queue=this.queue.filter(id=>this.tickets.get(id)?.online);
    return {round:this.round,queue,score:this.game.huntScore,
      gaps:this.seats.filter(s=>!s.id).map(s=>[s.team,s.ready-this.clock]),
      waits:queue.map(id=>Math.max(0,(this.tickets.get(id)?.eligible||0)-this.clock))};
  }
}
