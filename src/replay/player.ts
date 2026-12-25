export const elem = (s:string) => {
 const e=document.querySelector<HTMLElement>(s)
 if(!e)throw Error('Missing control '+s)
 return e
}
export function playback(times:number[],render:(index:number,fault:boolean)=>void, label:string) {
 const start=elem('[data-run]'), next=elem('[data-next]'), reset=elem('[data-restart]'), test=elem('[data-fault]')
 const dialog=document.querySelector('dialog')!
 let cursor=-1,paused=false,fault=false,timer=0,deadline=0,remaining=0
 const last=times.length-1
 function update(){
  start.textContent=fault||cursor===last?'Replay':cursor<0?label:paused?'Resume':'Pause'
  next.toggleAttribute('disabled',cursor===last||fault)
  reset.toggleAttribute('disabled',cursor===-1&&!fault)
  test.setAttribute('aria-pressed',String(fault))
  render(cursor,fault)
 }
 function advance(index:number,play:boolean){
  clearTimeout(timer);cursor=index;paused=!play;fault=false
  remaining=index<0||index===last?0:(times[index+1]-times[index])*1000
  update()
  if(!paused&&remaining)tick()
 }
 function tick(){deadline=performance.now()+remaining;timer=window.setTimeout(()=>advance(cursor+1,true),remaining)}
 start.onclick=()=>{
  if(cursor===last||cursor<0||fault)advance(0,true)
  else if(paused){paused=false;update();tick()}
  else {remaining=Math.max(1,deadline-performance.now());clearTimeout(timer);paused=true;update()}
 }
 next.onclick=()=>advance(Math.min(last,cursor+1),false)
 reset.onclick=()=>advance(-1,false)
 test.onclick=()=>{clearTimeout(timer);fault=!fault;paused=true;update()}
 for(const b of document.querySelectorAll<HTMLElement>('[data-evidence]')){
  b.onclick=()=>{if(!paused&&cursor>=0&&cursor<last)start.click();dialog.showModal()}
 }
 elem('[data-close]').onclick=()=>dialog.close()
 update()
}
