// No network, no application. Run once on each binary using Node 24.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
if(!process.argv[2]) throw Error('Supply a local pipe executable');
const browser=await chromium.launch({executablePath:resolve(process.argv[2])});
try{
 const context=await browser.newContext();
 const page=await context.newPage();
 const cdp=await context.newCDPSession(page);
 await cdp.send('Runtime.enable');
 await cdp.send('Performance.enable');
 const main=(await cdp.send('Runtime.evaluate',{expression:'globalThis'})).result.objectId;
 const {frameTree}=await cdp.send('Page.getFrameTree');
 const {executionContextId}=await cdp.send('Page.createIsolatedWorld',{frameId:frameTree.frame.id,worldName:'syntax-probe'});
 const isolated=(await cdp.send('Runtime.evaluate',{expression:'globalThis',contextId:executionContextId})).result.objectId;
 assert(main && isolated && main!==isolated);
 const call=async(text,n=1,target=main)=>{
  const reply=await cdp.send('Runtime.callFunctionOn',{objectId:target,functionDeclaration:text,arguments:[{value:n}],returnByValue:true,awaitPromise:true});
  assert(!reply.exceptionDetails,JSON.stringify(reply.exceptionDetails));
  return reply.result.value;
 };
 const collect=async()=>{
  try{await cdp.send('Runtime.collectGarbage')}
  catch(error){if(!/not found|wasn't found|unknown method/i.test(error.message))throw error;await cdp.send('HeapProfiler.collectGarbage')}
 };
 const fn='function fn(n){const old=this.previous;this.previous=fn;this.count=(this.count||0)+n;return [old===fn,fn.mark=(fn.mark||0)+1,this.count]}';
 assert.deepEqual(await call(fn,2),[false,1,2]);
 await collect();
 assert.deepEqual(await call(fn,3),[false,1,5]);
 assert.deepEqual(await call(fn,7,isolated),[false,1,7]);
 assert.deepEqual(await call(fn,-1),[false,1,4]);
 for(let i=1;i<4;i++){
  assert.equal(await call('(()=>{let x=0;return ()=>++x})()'),1);
  assert.equal(await call('async n => (await Promise.resolve(n))+globalThis.count',i),i+4);
  assert.equal(await call('function f(){function tag(v){const prev=globalThis.site;globalThis.site=v;return prev===v}return tag`a`}'),false);
 }
 const evalWrapper='function evalWrapper(n){return this.eval("(function fresh(x){const same=globalThis.last===fresh;globalThis.last=fresh;return [same,globalThis.count+x]})")(n)}';
 for(let i=1;i<=3;i++){
  assert.deepEqual(await call(evalWrapper,i),[false,4+i]);
  await collect();
 }
 assert.deepEqual(await call(evalWrapper,3,isolated),[false,10]);
 for(let i=1;i<=3;i++)assert.equal(await call('function direct(n){return eval("(()=>n)")()}',i),i);
 const body='function wrapper(n){let v=n;'+Array.from({length:63},(_,i)=>'v=(v+'+i+')|0;').join('')+'return v}';
 const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.filter(x=>x.name.startsWith('Syntax')||x.name==='JSHeapUsedSize').map(x=>[x.name,x.value]));
 const before=await metrics();
 const start=performance.now();
 for(let n=0;n<300;n++) assert.equal(await call(body,n),n+1953);
 const ms=performance.now()-start;
 const after=await metrics();
 console.log({calls:300,sourceBytes:body.length,ms,before,after});
 const viaEval='n=>globalThis.eval('+JSON.stringify('('+body+')')+')(n)';
 const evalStart=performance.now();
 for(let n=0;n<300;n++)assert.equal(await call(viaEval,n),n+1953);
 const viaEvalMs=performance.now()-evalStart;
 const afterEval=await metrics();
 console.log({calls:300,viaEvalMs,afterEval});
 if(process.argv.includes('--verify-counters')){
  const delta=(left,right,key)=>(right[key]??0)-(left[key]??0);
  assert.equal(delta(before,after,'SyntaxFactoryCalls'),300);
  assert.equal(delta(before,after,'SyntaxFactoryHits'),299);
  assert.equal(delta(after,afterEval,'SyntaxFactoryHits'),299);
  assert.equal(delta(after,afterEval,'SyntaxIndirectCalls'),300);
  assert.equal(delta(after,afterEval,'SyntaxIndirectHits'),299);
 }
}finally{await browser.close()}
