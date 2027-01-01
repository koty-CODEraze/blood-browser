// Run with node pipe-gc.mjs <local CDP executable>.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
if(!process.argv[2]) throw Error('Supply a local CDP executable');
const executablePath=resolve(process.argv[2]);
const browser=await chromium.launch({executablePath});
try {
  const context=await browser.newContext();
  await context.route('**/*',r=>r.abort());
  const page=await context.newPage();
  await page.setContent("<!doctype html><body></body>");
  const session=await context.newCDPSession(page);
  await session.send('Runtime.enable');
  async function run(fn){
    const {result,exceptionDetails}=await session.send('Runtime.evaluate',{expression:'('+fn.toString()+')()',returnByValue:true});
    assert(!exceptionDetails,JSON.stringify(exceptionDetails));
    assert.equal(result.value,true,fn.name);
  }
  await run(function setupGC(){
    const key={}, middle={}, map=new WeakMap();
    map.set(key,middle);
    map.set(middle,{n:12345678901234567890n,s:'日本語'.repeat(500)});
    const sym=Symbol('k雪');
    const proto={[sym]:key};
    const obj=Object.create(proto);
    obj[0]='a'.repeat(350)+'雪'.repeat(160);
    for(let i=0;i<20;i++)obj['field'+i]={n:i};
    const buffer=new Uint8Array(4096);
    buffer[4095]=177;
    const node=document.createElement('span');
    node.textContent='wrapper';
    document.documentElement.appendChild(node);
    node.local={obj, map, sym, buffer};
    globalThis.gcNode=node;
    globalThis.gcRef=new WeakRef(key);
    return true;
  });
  for(let i=0;i<3;i++){
    await session.send('Runtime.collectGarbage');
    await run(function afterGC(){
      const {obj,map,sym,buffer}=gcNode.local;
      const k=obj[sym], value=map.get(map.get(k));
      if(gcNode!==document.querySelector('span') || gcNode.textContent!=='wrapper')throw Error('wrapper');
      if(!k || gcRef.deref()!==k || sym.description!=='k雪')throw Error('symbol');
      if(value.n!==12345678901234567890n || value.s!=='日本語'.repeat(500))throw Error('weak value');
      if(obj[0]!=='a'.repeat(350)+'雪'.repeat(160) || obj.field19.n!==19 || buffer[4095]!==177)throw Error('slot');
      const next=Symbol('k雪');
      const proto=Object.getPrototypeOf(obj);
      proto[next]=k;
      delete proto[sym];
      gcNode.local.sym=next;
      // Create unrooted payload for a compaction opportunity on the next cycle.
      const dead='z'.repeat(1100000);
      return dead.length===1100000;
    });
  }
  console.log('GC guards passed');
}finally{await browser.close()}
