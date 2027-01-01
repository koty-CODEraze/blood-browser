// Browser checks only. Runs a local blank document in each supplied CDP executable.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
if(!process.argv[2]) throw Error('Supply one or more local CDP executables');
for(const file of process.argv.slice(2)){
 const browser=await chromium.launch({executablePath:resolve(file)});
 try{
  const context=await browser.newContext();
  await context.route('**/*',route=>route.abort());
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  const run=async fn=>{
   const {result,exceptionDetails}=await cdp.send('Runtime.evaluate',{expression:'('+fn.toString()+')()',returnByValue:true,awaitPromise:true});
   assert(!exceptionDetails,JSON.stringify(exceptionDetails));
   assert.equal(result.value,true);
   const {metrics}=await cdp.send('Performance.getMetrics');
   const counts=metrics.filter(m=>/^Syntax(ArrayBackedges|SloppyCalls|ArrowCalls|ArgumentChoices)$/.test(m.name));
   if(counts.length)console.log(fn.name,Object.fromEntries(counts.map(m=>[m.name,m.value])));
  };
  await run(function loops(){
   function check(test,name){if(!test)throw Error(name)}
   function sum(a){let s=0;for(let i=0;i<a.length;i++){s+=a[i]}return s}
   let a=[1,2,3];
   for(let round=0;round<4;round++){
    let seen=[];
    for(let i=0;i<a.length;i++){
     seen.push(i);
     if(i===0){a.push(4);continue}
     if(i===1)a.length=3;
    }
    check(seen.join(',')==='0,1,2','local grow/shrink/continue');
   }
   let captured=[1,2,3];
   function read(){
    const seen=[];
    for(let i=0;i<captured.length;i++){
     seen.push(captured[i]);
     if(i===0)captured=[8,9,10,11];
     if(i===2)captured.length=3;
    }
    return seen.join(',');
   }
   check(read()==='1,9,10','captured reassignment');
   let calls=0;
   const obj={get length(){calls++;return 3},0:4,1:5,2:6};
   check(sum(obj)===15 && calls===4,'getter');
   calls=0;
   const proxy=new Proxy([1,2,3],{get(t,k){if(k==='length')calls++;return t[k]}});
   check(sum(proxy)===6 && calls===4,'proxy');
   calls=0;
   let mixed=[1,2,3], walked=0;
   for(let i=0;i<mixed.length;i++){
    walked+=mixed[i];
    if(i===0)mixed={1:5,get length(){calls++;return 2}};
   }
   check(walked===6 && calls===2,'array to getter');
   let bound={get length(){throw Error('trap')}}, caught=false;
   try{sum(bound)}catch(e){caught=e.message==='trap'}
   check(caught,'throw');
   const huge=[];
   huge.length=2147483650;
   let count=0;
   for(let i=2147483646;i<huge.length;i++){if(++count>5)throw Error('overflow')}
   check(count===4,'overflow limit');
   let limit=[1,2,3],counter=0;
   for(let i=0;i<limit.length;i++){counter++;if(i===0)i='1'}
   check(counter===2,'changed counter type');
   const large=Array.from({length:32768},(_,i)=>i&3);
   check(sum(large)===49152,'long loop and polling');
   check(sum([])===0 && sum('12')==='012','non-array');
   return true;
  });
  await run(async function entries(){
   function check(test,name){if(!test)throw Error(name)}
   const receiver={x:4,make(){return (arg=2)=>this.x+arg}};
   const arrow=receiver.make();
   const bare=Function('return function f(x){if(x===0)return this===globalThis;if(x===1)return typeof this;return this.valueOf()}')();
   const strict=Function('return function f(x){"use strict";if(x)return this;return this===undefined}')();
   const member={bare,strict,arrow};
   for(let i=0;i<100;i++){
    check(arrow()===6 && member.arrow(8)===12,'lexical this');
    check(bare(0) && bare.call(null,0) && member.bare(1)==='object','sloppy this');
    check(bare.call(4,1)==='object' && bare.call(4,2)===4,'boxing');
    check(strict(0) && strict.call(null,1)===null && member.strict(1)===member,'strict this');
   }
   const nested=(n)=>{if(n<1)throw Error('expected');return 1+nested(n-1)};
   let caught=false;
   try{nested(16)}catch(e){caught=e.message==='expected'}
   check(caught,'exception stack');
   const asyncFn=async n=>n+await Promise.resolve(2);
   function* gen(n){yield n+3}
   for(let i=0;i<5;i++)check(await asyncFn(i)===i+2 && gen(i).next().value===i+3,'suspended');
   function C(x){this.x=x}
   check(new C(9).x===9,'constructor');
   let bad=false;
   try{new arrow()}catch(e){bad=e instanceof TypeError}
   check(bad,'arrow constructor');
   return true;
  });
  await run(function choices(){
   function check(ok,name){if(!ok)throw Error(name)}
   function choose(x,min,max){if(x<min)return min;if(x>max)return max;return x}
   function chooseEq(x,t,y){if(x===t)return y;return x}
   function identity(x){return x}
   const id=x=>x;
   const obj={};let calls=0;
   for(let i=0;i<64;i++){
    check(choose(i,4,17)===Math.min(Math.max(i,4),17),'decision');
    check(chooseEq(i,10,obj)===(i===10?obj:i),'argument identity');
    check(identity(obj)===obj && id(obj)===obj,'identity');
   }
   check(Number.isNaN(choose(NaN,3,5)) && Object.is(choose(-0,-1,1),-0),'NaN and -0');
   check(choose(1.125,0,1.25)===1.125 && choose(Infinity,1,4)===4,'double');
   check(choose('3',1,2)===2 && choose(9n,1n,3n)===3n,'non-number fallback');
   check(choose(5,2)===5 && identity()===undefined && chooseEq('a','a',obj)===obj,'missing argument');
   const converted={valueOf(){calls++;return 2}};
   check(choose(converted,1,3)===converted && calls===2,'coercions');
   let threw=false;
   try{choose(Symbol(),1,3)}catch(e){threw=e instanceof TypeError}
   check(threw,'symbol throw');
   function sideEffect(a,b){if(a>b)return a;calls++;return b}
   check(sideEffect(1,2)===2 && calls===3,'side effect');
   return true;
  });
  await page.setContent('<script type="module">globalThis.fromModule=()=>this;</script>');
  await run(function moduleFallback(){
   const receiver={f:globalThis.fromModule};
   for(let i=0;i<64;i++)if(receiver.f()!==undefined)throw Error('module this');
   return true;
  });
  console.log(file,'array, call and argument guards pass');
 }finally{await browser.close()}
}
