// Run these interpreter regression checks against local CDP pipe builds.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {resolve} from 'node:path';
if(!process.argv[2])throw Error('Supply local CDP executable(s)');
for(const file of process.argv.slice(2)){
 const browser=await chromium.launch({executablePath:resolve(file)});
 try{
  const context=await browser.newContext();
  await context.route('**/*',route=>route.abort());
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  const {frameTree}=await cdp.send('Page.getFrameTree');
  const {executionContextId}=await cdp.send('Page.createIsolatedWorld',{frameId:frameTree.frame.id,worldName:'interpreter-probe'});
  async function run(fn,world){
   const {result,exceptionDetails}=await cdp.send('Runtime.evaluate',{expression:'('+fn.toString()+')()',returnByValue:true,awaitPromise:true,...(world?{contextId:world}:{})});
   assert(!exceptionDetails,fn.name+' '+JSON.stringify(exceptionDetails));
   assert.equal(result.value,true,fn.name);
   console.log(file,fn.name,world?'isolated':'main','ok');
  }
  for(const world of [undefined,executionContextId]){
   await run(function applyKind(){
    function check(ok,k){if(!ok)throw Error(k)}
    if(globalThis.interpreterMark)throw Error('world leak');
    globalThis.interpreterMark=1;
    function add(a,b){return this.c+a+b}
    const bound=add.bind({c:3},5).bind({c:0});
    let invokes=0;
    const proxy=Proxy.revocable(bound,{apply(target,receiver,args){invokes++;return Reflect.apply(target,receiver,args)}});
    for(let i=0;i<20;i++){
     check([i].map(proxy.proxy)[0]===8+i,'bound callback');
     check(Reflect.apply(add,{c:1},[2,i])===3+i,'plain');
     check(Math.max.apply(null,[1,i])===(i||1),'native');
     check('x'.replace(/x/,()=>String(i))===String(i),'native callback');
    }
    check(invokes===20,'proxy count');
    proxy.revoke();
    let caught=0;
    try{Reflect.apply(proxy.proxy,null,[1])}catch(e){if(e instanceof TypeError)caught++}
    try{Reflect.apply({},null,[])}catch(e){if(e instanceof TypeError)caught++}
    check(caught===2,'call failures');
    function C(x){this.x=x}
    const BoundC=C.bind(null,9);
    check(new BoundC().x===9,'constructor');
    return true;
   },world);
   await run(function props(){
    function check(ok,k){if(!ok)throw Error(k)}
    function read(o,k){return Reflect.get(o,k)}
    for(let n=0;n<=12;n++){
     const o={};const sibling={};
     for(let i=0;i<n;i++){o['k'+i]=i;sibling['k'+i]=i+20}
     sibling.extra=37;
     check(read(o,'extra')===undefined && read(sibling,'extra')===37,'shape prefix '+n);
     for(let i=0;i<n;i++)check(read(o,'k'+i)===i,'present '+n);
     if(n){delete o.k0;check(read(o,'k0')===undefined,'delete');o.k0=88;check(read(o,'k0')===88,'restore')}
     const key=Symbol('k');o[key]=2;check(read(o,key)===2,'symbol');
    }
    const base={get a(){return this.b+2}},child=Object.create(base);child.b=5;
    check(read(child,'a')===7,'prototype receiver');
    Object.defineProperty(base,'a',{value:3});
    check(read(child,'a')===3,'getter replacement');
    const target={b:1,get a(){delete this.b;throw Error('sentinel')}};
    let raised=false;
    try{read(target,'a')}catch(e){raised=e.message==='sentinel'}
    check(raised&&read(target,'b')===undefined,'getter throw');
    const lazy=function named(a,b){};
    check(read(lazy,'name')==='named'&&read(lazy,'length')===2,'lazy keys');
    const o=Object.create(null);o[0]=4;o.f=7;
    check(read(o,'0')===4&&read(o,'f')===7,'index and null proto');
    check(read([1,2],'length')===2,'array length');
    return true;
   },world);
   await run(function equalTags(){
    function check(a,b,strict,loose){
     if((a===b)!==strict||(a!==b)===strict||(a==b)!==loose||(a!=b)===loose)throw Error('equality');
    }
    const x={},y={},s=Symbol('x');
    check(x,x,true,true);check(x,y,false,false);check(s,s,true,true);check(s,Symbol('x'),false,false);
    check(1,1n,false,true);check(22n,BigInt('22'),true,true);check(1n,2n,false,false);
    check(NaN,NaN,false,false);check(-0,0,true,true);check(true,1,false,true);check(null,undefined,false,true);
    check('abc',['a','bc'].join(''),true,true);check('0',0,false,true);
    let n=0;check({valueOf(){n++;return 2}},2,false,true);if(n!==2)throw Error('conversion count');
    let thrown=false;try{void({valueOf(){throw Error('expected')}}==1)}catch(e){thrown=e.message==='expected'}
    if(!thrown)throw Error('conversion throw');
    return true;
   },world);
   await run(async function suspension(){
    function check(v,m){if(!v)throw Error(m)}
    function verify(record,value,done){
     check(record.value===value && record.done===done,'iter value/done');
     check(Object.getPrototypeOf(record)===Object.prototype,'result realm');
     check(Reflect.ownKeys(record).join(',')==='value,done','insertion order');
     for(const key of ['value','done']){
      const d=Object.getOwnPropertyDescriptor(record,key);
      check(d.enumerable&&d.writable&&d.configurable,'descriptor');
     }
    }
    const log=[];
    function* nested(n){
     const token={name:'live'};
     try{
      const ack=yield n+1;
      if(ack!==n+2 || token.name!=='live')throw Error('register state');
      yield n+3;
      return 99;
     }finally{log.push('inner')}
    }
    function* outer(){try{return yield* nested(7)}finally{log.push('outer')}}
    const g=outer();
    const first=g.next();verify(first,8,false);first.value=-1;first.done=true;
    const second=g.next(9);verify(second,10,false);check(first!==second,'fresh');
    verify(g.next(),99,true);verify(g.next(),undefined,true);
    check(log.join(',')==='inner,outer','return finalizers');
    log.length=0;
    const interrupted=outer();interrupted.next();verify(interrupted.return(42),42,true);
    check(log.join(',')==='inner,outer','early return');
    const failure=outer();failure.next();let threw=false;
    try{failure.throw(88)}catch(e){threw=e===88}
    check(threw,'delegated throw');
    const it=[3,4].values();verify(it.next(),3,false);verify(it.next(),4,false);verify(it.next(),undefined,true);
    const custom={*[Symbol.iterator](){yield 4;yield 5}};
    check([...custom].join(',')==='4,5','spread');
    async function resume(x){let a=x+1,b=x+2;try{await Promise.resolve(x);return a+b}finally{log.push('async')}}
    check(await resume(6)===15 && log[log.length-1]==='async','await');
    return true;
   },world);
   await run(function moves(){
    function pack(x,y,z,t){return [z,x,y,t]}
    for(let i=0;i<64;i++){
     const p=pack(i,3,4,'word');
     if(p.join(',')!=='4,'+i+',3,word')throw Error('arguments');
    }
    const names=Array.from({length:280},(_,i)=>'p'+i);
    const f=Function(...names,'return [p0,p127,p255,p279]');
    if(f(...names).join(',')!=='p0,p127,p255,p279')throw Error('wide registers');
    const trace=[];
    for(let i=0;i<8;i++){
     try{if(i===3)throw Error('a');if(i===5)continue;trace.push(i)}
     catch(e){trace.push(e.message)}finally{trace.push('!')}
    }
    if(trace.join('')!=='0!1!2!a!4!!6!7!')throw Error('control flow');
    return true;
   },world);
  }
 }finally{await browser.close()}
}
