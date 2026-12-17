import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readerServer} from '../server/reader.mjs';

const origin='http://127.0.0.1:8000';
async function setup(t){
  let time=Date.now();
  const admin=randomBytes(32).toString('base64url');
  const app=readerServer({origin,admin,now:()=>time});
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok));
  t.after(()=>app.close());
  async function send(route,body={},token='',from=origin){
    const r=await fetch('http://127.0.0.1:'+app.address().port+'/'+route,{method:'POST',
      headers:{origin:from,'Content-Type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
    return {status:r.status,...await r.json()};
  }
  return {send,admin,advance:n=>time+=n};
}
test('Accounts are isolated and readers can sign out, sync and delete their own data',async t=>{
  const {send,advance}=await setup(t);
  const a=await send('create'),b=await send('create');
  assert.equal(a.status,200);
  assert.notEqual(a.key,b.key);
  const saved=[['SAMPLE','f42c1']];
  assert.equal((await send('push',{saved},a.session)).status,200);
  assert.equal((await send('pull',{},a.key)).status,401);
  assert.deepEqual((await send('pull',{},b.session)).saved,[]);
  assert.deepEqual((await send('pull',{},a.session)).saved,saved);
  assert.equal((await send('logout',{},a.session)).status,200);
  assert.equal((await send('pull',{},a.session)).status,401);
  const login=await send('login',{key:a.key});
  assert.deepEqual((await send('pull',{},login.session)).saved,saved);
  assert.equal((await send('delete',{},login.session)).status,200);
  assert.equal((await send('login',{key:a.key})).status,401);
  assert.equal((await send('pull',{},login.session)).status,401);
  advance(8*3600000);
  assert.equal((await send('pull',{},b.session)).status,401);
});
test('Strict payload, origin, size and rate limits',async t=>{
  const {send}=await setup(t);
  assert.equal((await send('create',{},'','https://elsewhere.test')).status,403);
  const a=await send('create');
  for(const saved of [['bad'],[['ABC','invalid']],Array(201).fill(['X','0'])])
    assert.equal((await send('push',{saved},a.session)).status,400);
  assert.equal((await send('push',{saved:'x'.repeat(48001)},a.session)).status,413);
  for(let i=0;i<9;i++)assert.equal((await send('login',{key:'bad'})).status,401);
  assert.equal((await send('login',{key:'bad'})).status,429);
});
test('Only anonymous aggregate counts. Admin authentication and 90 day expiry',async t=>{
  const {send,admin,advance}=await setup(t);
  const a=await send('create');
  for(const payload of [{query:'Anything',metric:'search'},{metric:'unknown'}])
    assert.equal((await send('event',payload)).status,400);
  assert.equal((await send('event',{metric:'search'},a.session)).status,400);
  for(let i=0;i<2;i++)assert.equal((await send('event',{metric:'search'})).status,200);
  assert.equal((await send('insights',{},a.session)).status,403);
  const {counts}=await send('insights',{},admin);
  assert.deepEqual(counts,[{day:new Date().toISOString().slice(0,10),metric:'search',total:2}]);
  advance(90*86400000);
  assert.deepEqual((await send('insights',{},admin)).counts,[]);
});

