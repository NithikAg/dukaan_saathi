const {Pool}=require('pg'),crypto=require('crypto'),{setPass}=require('./server.js');
(async()=>{const db=new Pool({connectionString:process.env.DATABASE_URL});
const u=(await db.query('SELECT id FROM users WHERE phone=$1',[process.argv[2]||''])).rows[0];
if(!u)console.log('No such account');else{const p=crypto.randomBytes(5).toString('hex');await setPass(db,u.id,p);await db.query('DELETE FROM sessions WHERE user_id=$1',[u.id]);console.log('Temporary password:',p)}
await db.end()})();
