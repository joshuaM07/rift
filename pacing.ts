// One sample per second. Deliberately recover more slowly than we shed work.
export class Quality {
  level = 0;
  slow = 0;
  fast = 0;
  sample(fps:number,auto:boolean) {
    if(!auto) this.level=0;
    this.slow=auto && fps<49 ? this.slow+1 : 0;
    this.fast=auto && fps>=58 ? this.fast+1 : 0;
    if(this.slow>=2 || this.fast>=10){
      this.level=Math.min(2,Math.max(0,this.level+(this.slow?1:-1)));
      this.fast=this.slow=0;
    }
    return this.level;
  }
}
export class Cadence {
  jitter=0;
  sample(gap:number) {
    this.jitter=gap>0 && gap<300 ? .88*this.jitter+.12*Math.min(45,Math.abs(gap-50)) : 0;
  }
  get window(){return 50+Math.min(17,this.jitter*.65)}
  get correction(){return 75+Math.min(50,this.jitter*2)}
}
