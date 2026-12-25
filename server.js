const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {Pool}=require('pg');
const FILES={'index.html':'text/html; charset=utf-8','cloud.js':'text/javascript','sw.js':'text/javascript','manifest.json':'application/manifest+json','icon-192.png':'image/png','icon-512.png':'image/png'};
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const scrypt=(p,salt)=>new Promise((ok,no)=>crypto.scrypt(p,salt,64,(e,k)=>e?no(e):ok(k)));
const KEY=()=>sha(process.env.DATA_KEY||'');
const seal=s=>{const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',Buffer.from(KEY(),'hex'),iv),d=Buffer.concat([c.update(s,'utf8'),c.final()]);return 'v1:'+Buffer.concat([iv,c.getAuthTag(),d]).toString('base64')};
const open=s=>{if(!s.startsWith('v1:'))return s;const b=Buffer.from(s.slice(3),'base64'),c=crypto.createDecipheriv('aes-256-gcm',Buffer.from(KEY(),'hex'),b.subarray(0,12));c.setAuthTag(b.subarray(12,28));return Buffer.concat([c.update(b.subarray(28)),c.final()]).toString('utf8')};
async function setPass(db,id,pass){const salt=crypto.randomBytes(16).toString('hex');await db.query('UPDATE users SET salt=$1,hash=$2 WHERE id=$3',[salt,(await scrypt(pass,salt)).toString('hex'),id])}
async function newCode(db,id){const c=crypto.randomBytes(8).toString('hex');await db.query('UPDATE users SET rec=$1 WHERE id=$2',[sha(c),id]);return c}
const tries=new Map();
function limited(k){const now=Date.now(),a=(tries.get(k)||[]).filter(t=>now-t<9e5);a.push(now);tries.set(k,a);return a.length>10}
function body(req){return new Promise((ok,no)=>{let n=0,c=[];req.on('data',d=>{n+=d.length;if(n>15e6){no({code:413});req.destroy()}else c.push(d)});req.on('end',()=>{try{ok(JSON.parse(Buffer.concat(c)||'{}'))}catch(e){no({code:400})}})})}
function send(res,code,obj){res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}

function app(db){return async(req,res)=>{
  try{
    const url=req.url.split('?')[0];
    if(!url.startsWith('/api/')){
      const name=url==='/'?'index.html':url.slice(1);
      if(!Object.hasOwn(FILES,name)){res.writeHead(404);return res.end('Not found')}
      res.writeHead(200,{'Content-Type':FILES[name],'Cache-Control':'no-cache'});
      return fs.createReadStream(path.join(__dirname,name)).pipe(res);
    }
    if(req.method==='POST'&&(url==='/api/signup'||url==='/api/login'||url==='/api/reset')){
      const b=await body(req),phone=String(b.phone||''),pass=String(b.password||'');
      if(!/^\d{10}$/.test(phone)||pass.length<6||pass.length>100)return send(res,400,{error:'input'});
      const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',')[0];
      if(limited(ip+phone)||limited('p'+phone))return send(res,429,{error:'slow'});
      let id,code;
      if(url==='/api/signup'){
        const salt=crypto.randomBytes(16).toString('hex'),hash=(await scrypt(pass,salt)).toString('hex');
        const r=await db.query('INSERT INTO users(phone,salt,hash) VALUES($1,$2,$3) ON CONFLICT (phone) DO NOTHING RETURNING id',[phone,salt,hash]);
        if(!r.rows[0])return send(res,409,{error:'exists'});
        id=r.rows[0].id;code=await newCode(db,id);
      }else if(url==='/api/reset'){
        const u=(await db.query('SELECT id,rec FROM users WHERE phone=$1',[phone])).rows[0];
        if(!u||u.rec!==sha(String(b.code||'').toLowerCase().replace(/[^0-9a-f]/g,'')))return send(res,401,{error:'wrong'});
        id=u.id;await setPass(db,id,pass);code=await newCode(db,id);await db.query('DELETE FROM sessions WHERE user_id=$1',[id]);
      }else{
        const u=(await db.query('SELECT * FROM users WHERE phone=$1',[phone])).rows[0];
        if(!u||!crypto.timingSafeEqual(Buffer.from(u.hash,'hex'),await scrypt(pass,u.salt)))return send(res,401,{error:'wrong'});
        id=u.id;
      }
      const token=crypto.randomBytes(32).toString('hex');
      await db.query('INSERT INTO sessions(token,user_id) VALUES($1,$2)',[sha(token),id]);
      return send(res,200,{token,code});
    }
    const th=sha(String(req.headers.authorization||'').replace('Bearer ',''));
    const s=(await db.query('SELECT user_id FROM sessions WHERE token=$1',[th])).rows[0];
    if(!s)return send(res,401,{error:'auth'});
    const uid=s.user_id;
    if(url==='/api/logout'&&req.method==='POST'){await db.query('DELETE FROM sessions WHERE token=$1',[th]);return send(res,200,{})}
    if(url==='/api/device'&&req.method==='POST'){
      const dev=String((await body(req)).dev||'').slice(0,40),rows=(await db.query('SELECT dev,n FROM devices WHERE user_id=$1',[uid])).rows;
      let d=rows.find(r=>r.dev===dev);
      if(!d){d={n:rows.length+1};await db.query('INSERT INTO devices(user_id,dev,n) VALUES($1,$2,$3)',[uid,dev,d.n])}
      return send(res,200,{n:d.n});
    }
    if(url==='/api/data'&&req.method==='GET'){
      const v=+new URLSearchParams(req.url.split('?')[1]).get('v');
      if(v){const c=(await db.query('SELECT version FROM users WHERE id=$1',[uid])).rows[0];if(c.version===v)return send(res,200,{version:v,same:true})}
      const u=(await db.query('SELECT data,version FROM users WHERE id=$1',[uid])).rows[0];
      return send(res,200,{data:u.data?JSON.parse(open(u.data)):null,version:u.version});
    }
    if(url==='/api/data'&&req.method==='PUT'){
      const b=await body(req);
      if(!b.data||!Array.isArray(b.data.products))return send(res,400,{error:'input'});
      const r=await db.query('UPDATE users SET data=$1,version=version+1 WHERE id=$2 AND version=$3 RETURNING version',[seal(JSON.stringify(b.data)),uid,b.base|0]);
      return r.rows[0]?send(res,200,{version:r.rows[0].version}):send(res,409,{error:'conflict'});
    }
    send(res,404,{error:'none'});
  }catch(e){if(!e.code||typeof e.code!=='number')console.error(e);if(!res.headersSent)send(res,typeof e.code==='number'?e.code:500,{error:'server'})}
}}
const SCHEMA=['CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY,phone TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL,data TEXT,version INT NOT NULL DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INT NOT NULL)',
  'ALTER TABLE users ADD COLUMN IF NOT EXISTS rec TEXT',
  'CREATE TABLE IF NOT EXISTS devices(user_id INT NOT NULL,dev TEXT NOT NULL,n INT NOT NULL,UNIQUE(user_id,dev),UNIQUE(user_id,n))'];
async function start(db,port){for(const q of SCHEMA)await db.query(q);return http.createServer(app(db)).listen(port)}
module.exports={start,setPass};
if(require.main===module){
  if(!process.env.DATABASE_URL||String(process.env.DATA_KEY||'').length<20){console.error('Set DATABASE_URL and DATA_KEY (20+ characters)');process.exit(1)}
  const db=new Pool({connectionString:process.env.DATABASE_URL});
  db.on('error',e=>console.error(e.message));
  start(db,process.env.PORT||3000).catch(e=>{console.error(e);process.exit(1)});
}
