import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestJson } from '../lib/api/request-manager.mjs';
import { createServer } from 'node:http';
test('fresh requests, concurrent sharing, isolated objects and headers', async () => {
 let calls=0;
 const server=createServer((req,res)=>{calls++; const n=calls; setTimeout(()=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify({n}));},30);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url=`http://127.0.0.1:${server.address().port}/`;
 try {
 const [a,b]=await Promise.all([requestJson('test',url,{share:true}),requestJson('test',url,{share:true})]);
 assert.equal(calls,1); assert.deepEqual(a,b); assert.notEqual(a,b);
 await requestJson('test',url,{share:true}); assert.equal(calls,2);
 await Promise.all([requestJson('test',url),requestJson('test',url)]); assert.equal(calls,4);
 await Promise.all([requestJson('test',url,{share:true,headers:{'x-test':'a'}}),requestJson('test',url,{share:true,headers:{'x-test':'b'}})]); assert.equal(calls,6);
 } finally {server.closeAllConnections(); await new Promise(r=>server.close(r));}
});
