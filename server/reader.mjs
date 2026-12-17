// Optional review service. This file and its database are never included in the static Pages build.
import {createServer} from 'node:http';
import {randomBytes, createHash, timingSafeEqual} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';

const token=()=>randomBytes(32).toString('base64url');
const hash=value=>createHash('sha256').update(value).digest();
const oneHour=3600000;
const events=new Set(['request','study','search','compare',...Array.from({length:7},(_,i)=>'stage'+(i+1)),
  ...['lcp','shift','interaction'].flatMap(k=>['Good','Moderate','Poor'].map(v=>k+v))]);
function validSaved(value){
  return Array.isArray(value)&&value.length<=200&&value.every(row=>
    Array.isArray(row)&&row.length===2&&row.every(v=>typeof v==='string')&&
    /^[A-Z0-9_!~.*'()%-]{1,160}$/.test(row[0])&&/^[0-9a-f]{1,8}$/.test(row[1]))&&
    new Set(value.map(([name])=>name)).size===value.length;
}
export function readerServer({path=':memory:',origin='http://127.0.0.1:8000',admin='',now=Date.now}={}){
  if(new URL(origin).origin!==origin||!/^https:\/\/|^http:\/\/(?:127\.0\.0\.1|localhost)(?::|$)/.test(origin))
    throw Error('Choose one HTTPS origin or a local test origin');
  const db=new DatabaseSync(path);
  db.exec(`PRAGMA foreign_keys=ON;
    PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS readers(id INTEGER PRIMARY KEY, keyhash BLOB NOT NULL UNIQUE, saved TEXT NOT NULL DEFAULT '[]');
    CREATE TABLE IF NOT EXISTS sessions(digest BLOB PRIMARY KEY, reader INTEGER REFERENCES readers(id) ON DELETE CASCADE, expires INTEGER);
    CREATE TABLE IF NOT EXISTS counts(day TEXT, metric TEXT, total INTEGER, PRIMARY KEY(day,metric));`);
  let windowStart=now();
  const limits=new Map();
  const server=createServer(async(req,res)=>{
    const reply=(code,data={})=>{
      res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(JSON.stringify(data));
    };
    if(req.headers.origin!==origin)return reply(403);
    res.setHeader('Access-Control-Allow-Origin',origin);
    res.setHeader('Access-Control-Allow-Headers','authorization, content-type');
    res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
    res.setHeader('Vary','Origin');
    if(req.method==='OPTIONS')return reply(204);
    if(req.method!=='POST'||req.headers['content-type']?.split(';')[0]!=='application/json')return reply(415);
    const action=req.url.slice(1);
    if(!['login','create','delete','push','pull','event','logout','insights'].includes(action))return reply(404);
    const time=now();
    if(time-windowStart>=60000){limits.clear();windowStart=time}
    const limited=action==='create'||action==='login';
    const addr=req.socket.remoteAddress+(limited?'auth':'api');
    limits.set(addr,1+(limits.get(addr)||0));
    if(limits.get(addr)>(limited?10:120))return reply(429);
    let body;
    try{
      let length=0;
      const chunks=[];
      for await(const chunk of req){
        length+=chunk.length;
        if(length>48000)return reply(413);
        chunks.push(chunk);
      }
      body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    }catch{return reply(400)}
    const fields={login:'key',event:'metric',push:'saved'};
    if(!body||typeof body!=='object'||Array.isArray(body)||
       Object.keys(body).length!==(fields[action]?1:0)||fields[action]&&!Object.hasOwn(body,fields[action]))return reply(400);
    const bearer=req.headers.authorization?.match(/^Bearer ([\w-]{43,128})$/)?.[1]||'';
    try{
      db.prepare('DELETE FROM sessions WHERE expires<=?').run(time);
      db.prepare('DELETE FROM counts WHERE day<?').run(new Date(time-89*24*oneHour).toISOString().slice(0,10));
      if(action==='event'){
        if(!events.has(body.metric)||req.headers.authorization)return reply(400);
        db.prepare('INSERT INTO counts VALUES(?,?,1) ON CONFLICT(day,metric) DO UPDATE SET total=total+1')
          .run(new Date(time).toISOString().slice(0,10),body.metric);
        return reply(200);
      }
      if(action==='insights'){
        if(!bearer||admin.length<43||!timingSafeEqual(hash(admin),hash(bearer)))return reply(403);
        return reply(200,{counts:db.prepare('SELECT * FROM counts ORDER BY day,metric').all()});
      }
      if(action==='login'||action==='create'){
        const key=action==='create'?token():body.key;
        if(typeof key!=='string'||!/^[\w-]{43}$/.test(key))return reply(401);
        if(action==='create')db.prepare('INSERT INTO readers(keyhash) VALUES(?)').run(hash(key));
        const account=db.prepare('SELECT id FROM readers WHERE keyhash=?').get(hash(key));
        if(!account)return reply(401);
        const session=token();
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(session),account.id,time+8*oneHour);
        return reply(200,action==='create'?{session,key}:{session});
      }
      const id=db.prepare('SELECT reader FROM sessions WHERE digest=? AND expires>?').get(hash(bearer),time)?.reader;
      if(!id)return reply(401);
      if(action==='push'){
        if(!validSaved(body.saved))return reply(400);
        db.prepare('UPDATE readers SET saved=? WHERE id=?').run(JSON.stringify(body.saved),id);
      }
      if(action==='pull')return reply(200,{saved:JSON.parse(db.prepare('SELECT saved FROM readers WHERE id=?').get(id).saved)});
      if(action==='logout')db.prepare('DELETE FROM sessions WHERE digest=?').run(hash(bearer));
      if(action==='delete')db.prepare('DELETE FROM readers WHERE id=?').run(id);
      return reply(200);
    }catch{return reply(500)}
  });
  server.requestTimeout=10000;
  server.on('close',()=>db.close());
  return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  process.umask(0o077);
  const app=readerServer({path:process.env.READER_DB,origin:process.env.READER_ORIGIN,admin:process.env.READER_ADMIN});
  app.listen(8787,'127.0.0.1',()=>console.log('Review service listening on loopback port 8787'));
}

