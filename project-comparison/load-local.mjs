import http from 'node:http';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { freemem } from 'node:os';

const users = 300, seconds = 60, timeoutMs = 30000;
const mode = isMainThread ? process.argv[2] : workerData.mode;
if (!['ipo','home','home-isolated'].includes(mode)) throw new Error('Supply ipo, home or home-isolated');
const ipo = mode === 'ipo';
const route = ipo ? '/api/ipo/open' : '/';
const delayMs = ipo ? 500 : 100;
const data = Array.from({length: 9}, (_,i)=>({co_code:100+i,lname:'Fixture Company '+i+' Limited',price:120+i}));
const expected = JSON.stringify({data});
const host = '127.0.0.1';
const round = n=>Math.round(n*100)/100;
async function run(port) {
  const agent = new http.Agent({keepAlive:true,maxSockets:users,maxFreeSockets:users});
  let newsCount=0;
  function get() {
    return new Promise(resolve=>{
      const req = http.get({host,port,agent,path:route,signal:AbortSignal.timeout(timeoutMs)},res=>{
        let body='';
        res.setEncoding('utf8');
        res.on('data',chunk=>{body+=chunk});
        res.on('error',()=>resolve('stream error'));
        res.on('end',()=>{
          if(res.statusCode!==200) return resolve('HTTP '+res.statusCode);
          const valid=ipo ? body===expected :
            body.includes('Stock Market Today: Live NSE, BSE Updates') && body.includes('</html>') && !body.includes('NEXT_HTTP_ERROR_FALLBACK;500') && !body.includes('$RX(');
          if(valid && !ipo && body.includes('Fixture News')) newsCount++;
          resolve(valid?'ok':'invalid body');
        });
      });
      req.on('error',e=>resolve(e.code==='ABORT_ERR'?'timeout':e.code||'error'));
    });
  }
  const warmup=await get();
  if(!ipo && !newsCount) throw new Error('Missing news on warmup');
  newsCount=0;
  if(warmup!=='ok') throw new Error('Warmup failed: '+warmup);
  parentPort.postMessage('warm');
  await once(parentPort,'message');
  let peak=0, active=0, completedInWindow=0, okInWindow=0;
  const totals={}, samples=[];

  const start=performance.now(), end=start+seconds*1000;
  async function user() {
    let count=0;
    while(performance.now()<end) {
      const t=performance.now();
      peak=Math.max(peak,++active);
      const result=await get();
      const done=performance.now();
      active--; count++;
      if(done<=end) {
        completedInWindow++;
        if(result==='ok') okInWindow++;
      }
      totals[result]=(totals[result]||0)+1;
      if(result==='ok') samples.push(done-t);
      else await sleep(100);
    }
    return count;
  }
  const timer=setInterval(()=>console.log('Seconds',Math.floor((performance.now()-start)/1000),'active',active,'completed',totals,'free MiB',Math.round(freemem()/1048576)),15000);
  const counts=await Promise.all(Array.from({length:users},user));
  clearInterval(timer);
  const elapsed=performance.now()-start;
  agent.destroy();
  const started=counts.reduce((a,b)=>a+b,0);
  samples.sort((a,b)=>a-b);
  const p=f=>round(samples[Math.ceil(samples.length*f)-1]);
  parentPort.postMessage({route,users,seconds,timeoutMs,delayMs,peak,started,completedInWindow,okInWindow,
    pagesWithNews:ipo?undefined:newsCount,successfulRps:round(okInWindow/seconds),drainMs:round(Math.max(0,elapsed-seconds*1000)),
    totals,failed:started-samples.length,requestsPerUser:{min:Math.min(...counts),max:Math.max(...counts)},
    successfulLatencyMs:{mean:round(samples.reduce((a,b)=>a+b,0)/samples.length),median:p(.5),p95:p(.95),p99:p(.99),max:p(1)}});
}
if(!isMainThread && workerData.wp) {
  const counts={posts:0,categories:0,finished:0,aborted:0};
  const wp=http.createServer(async(req,res)=>{
    const category=req.url.includes('/categories');
    counts[category?'categories':'posts']++;
    res.on('finish',()=>counts.finished++);
    res.on('close',()=>{if(!res.writableFinished)counts.aborted++});
    await sleep(delayMs);
    res.setHeader('content-type','application/json');
    res.end(JSON.stringify(category?[{id:1}]:[{id:1,slug:'fixture-news',title:{rendered:'Fixture News'},date:'2026-01-01T00:00:00',excerpt:{rendered:'Example'},link:'http://127.0.0.1:1/fixture-news'}]));
  });
  wp.listen(0,host);
  await once(wp,'listening');
  parentPort.postMessage(wp.address().port);
  parentPort.on('message',msg=>{
    if(msg==='reset') for(const key of Object.keys(counts)) counts[key]=0;
    parentPort.postMessage(counts);
  });
} else if(!isMainThread) {
  await run(workerData.port);
} else {
  let upstream=0, peakRssMiB=0, errors=0;
  const origin='http://127.0.0.1:1';
  Object.assign(process.env,{NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',API_REQUEST_METRICS:'0',CMOTS_ORIGIN:origin,ACCORD_ORIGIN:origin,EP_ORIGIN:origin,UNICORN_V1_ORIGIN:origin,WORDPRESS_API:origin+'/wp-json/wp/v2'});
  // Isolate provider fetches in this process. Never contact the online services.
  globalThis.fetch=async function mockProvider(input,opts) {
    const path=new URL(input.url||input).pathname;
    upstream++;
    await sleep(delayMs,undefined,{signal:opts?.signal||input.signal});
    if(path.includes('OpenIssues/')) return Response.json({data});
    if(path.includes('/categories')) return Response.json([{id:1}]);
    if(path.includes('/posts')) return Response.json([{id:1,slug:'fixture-news',title:{rendered:'Fixture News'},date:'2026-01-01T00:00:00',excerpt:{rendered:'Example'},link:origin+'/fixture-news'}]);
    return Response.json({data:[]});
  };
  // WordPress uses node:http directly, so give it a loopback fixture too.
  let wp, wpWorker;
  if(mode==='home-isolated') {
    wpWorker=new Worker(new URL(import.meta.url),{workerData:{mode,wp:true}});
    const [port]=await once(wpWorker,'message');
    process.env.WORDPRESS_API='http://'+host+':'+port+'/wp-json/wp/v2';
    process.env.WORDPRESS_DATA_TOKEN='fixture';
  } else if(!ipo) {
    const fixture=globalThis.fetch;
    wp=http.createServer(async (req,res)=>{
      const response=await fixture(origin+req.url);
      res.setHeader('content-type','application/json');
      res.end(await response.text());
    });
    wp.listen(0,host);
    await once(wp,'listening');
    process.env.WORDPRESS_API='http://'+host+':'+wp.address().port+'/wp-json/wp/v2';
    process.env.WORDPRESS_DATA_TOKEN='fixture';
  }
  const next=createRequire(import.meta.url)('next');
  const app=next({dev:false,hostname:host});
  await app.prepare();
  const handle=app.getRequestHandler();
  const server=http.createServer((req,res)=>handle(req,res));
  server.listen(0,host);
  await once(server,'listening');
  const worker=new Worker(new URL(import.meta.url),{workerData:{mode,port:server.address().port}});
  const monitor=setInterval(()=>{peakRssMiB=Math.max(peakRssMiB,Math.round(process.memoryUsage.rss()/1048576))},250);
  const originalError=console.error;
  console.error=()=>{errors++};
  try {
    const [ready]=await once(worker,'message');
    if(ready!=='warm'||!upstream) throw new Error('Warmup did not use fixture');
    console.log('Warmup passed',route,'fixture calls',upstream);
    if(wpWorker){wpWorker.postMessage('reset');await once(wpWorker,'message');}
    upstream=errors=0;
    worker.postMessage('go');
    const [result]=await once(worker,'message');
    if(wpWorker){
      wpWorker.postMessage('read');
      const [counts]=await once(wpWorker,'message');
      result.isolatedWordPress=counts;
      upstream+=counts.posts+counts.categories;
    }
    Object.assign(result,{mockProviderCalls:upstream,serverConsoleErrors:errors,peakProcessMiB:peakRssMiB,
      scenario:'Local production build, single server and load worker on same machine. Closed loop GET, no pause on success. One warm-up excluded. End-to-end HTTP, no browser assets or JS. Synthetic fetch responses.',
      fixtures:ipo?'9 IPO rows':'Small IPO and news fixtures, other feeds empty'});
    console.log(JSON.stringify(result,null,2));
    writeFileSync(new URL('./load-'+mode+'.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
  } finally {
    console.error=originalError;
    clearInterval(monitor);
    await worker.terminate();
    server.closeAllConnections();
    server.close();
    await wpWorker?.terminate();
    wp?.closeAllConnections();
    wp?.close();
    await app.close();
  }
}


