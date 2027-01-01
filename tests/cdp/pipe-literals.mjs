import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.argv[2]});
try{
 const page=await browser.newPage();
 await page.route('**/*',r=>r.abort());
 const cdp=await page.context().newCDPSession(page);
 const f=[];
 for(let n=0;n<20;n++){
  const items=Array.from({length:n},(_,i)=>'x+'+i);
  f.push('x=>[['+items.join(',')+'],{'+items.map((k,i)=>'v'+i+':'+k).join(',')+'},['+items.map((k,i)=>i%3===0?'':k).join(',')+',]]');
 }
 const src='['+f.join(',')+']';
 function sweep(s){
  let factories=eval(s), kept=[];
  for(let i=0;i<20000;i++){
   let v=factories[i%20](i);
   if(i%1000<20)kept.push(v);
  }
  for(let j=0;j<kept.length;j++){
   const [a,o,h]=kept[j],n=j%20;
   if(a.length!==n || Object.keys(o).length!==n)throw Error('extent');
   if(n>0 && (0 in h || a[0]!==o.v0))throw Error('hole');
   a.push(o);a.push(h);a.push(a);
   o.ref=a;
  }
  globalThis.retained=kept;
  return kept.length;
 }
 function inspect(){
  let hash=0;
  for(let i=0;i<retained.length;i++){
   const [a,o,h]=retained[i],n=i%20;
   if(o.ref!==a||a[n]!==o||a[n+1]!==h||a[n+2]!==a)throw Error('identity');
   for(let j=0;j<n;j++){
    if(o['v'+j]!==a[j]||(j%3!==0&&h[j]!==a[j]))throw Error('content');
    hash=(hash*31+a[j])|0;
   }
   a.length=n;
  }
  return hash;
 }
 for(let i=0;i<2;i++){
  const expect=sweep(src);
  assert.equal(await page.evaluate(sweep,src),expect);
  await cdp.send('Runtime.collectGarbage');
  assert.equal(await page.evaluate(inspect),inspect());
 }
 console.log('allocation guards passed');
}finally{await browser.close()}
