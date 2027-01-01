import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const args=process.argv.slice(3);
const browser=await chromium.launch({executablePath:process.argv[2],args});
try{
 const page=await browser.newPage();
 await page.route('**/*',r=>r.abort());
 await page.setContent('<style>button {position:absolute;left:5px;top:5px;}</style><button onclick="window.clicked=performance.now()">Run</button>');
 const data=await page.evaluate(async()=>{
  const frames=[],pairs=[],start=performance.now();
  let early=false,cancelled=false;
  const id=requestAnimationFrame(()=>cancelled=true);
  cancelAnimationFrame(id);
  const timer=new Promise(resolve=>setTimeout(()=>{early=performance.now()-start<99;resolve()},100));
  await Promise.all([timer,new Promise(resolve=>{
   function next(){
    requestAnimationFrame(t=>frames.push(t));
    requestAnimationFrame(t=>{
      pairs.push(t);
      if(pairs.length===24)resolve();else next();
    });
   }
   next();
  })]);
  return {frames,pairs,early,cancelled,wall:performance.now()-start};
 });
 assert.deepEqual(data.frames,data.pairs);
 assert(!data.early&&!data.cancelled);
 const delta=data.frames.slice(1).map((x,i)=>x-data.frames[i]);
 assert(delta.every(n=>n>0));
 const median=delta.sort((a,b)=>a-b)[11];
 const rate=Number(args.find(a=>a.startsWith('--display-refresh-hz='))?.split('=')[1]||60);
 assert(Math.abs(median-1000/rate)<0.65,JSON.stringify({median,rate}));
 await page.evaluate(()=>{
  const b=document.querySelector('button');
  window.motionStart=performance.now();
  const frame=()=>{
    const elapsed=performance.now()-motionStart;
    b.style.left=5+Math.min(elapsed,150)+'px';
    if(elapsed<150) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
 });
 await page.getByRole('button',{name:'Run'}).click({timeout:4000});
 const clickDelay=await page.evaluate(()=>clicked-motionStart);
 assert(clickDelay>=149,JSON.stringify({clickDelay}));
 console.log(JSON.stringify({args,median,clickDelay,wall:data.wall}));
}finally{await browser.close()}
