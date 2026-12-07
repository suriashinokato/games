/* One-time migration helper. Uses the authenticated Wrangler CLI and the official
 * Cloudflare API. Real rows are accepted through hidden stdin only. */
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [mode,account]=process.argv.slice(2),c=JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url)));
if(!/^[a-f\d]{32}$/.test(account??''))throw Error('Cloudflare account ID required.');
const cli=new URL('../node_modules/wrangler/bin/wrangler.js',import.meta.url);
import {fileURLToPath} from 'node:url';
const token=JSON.parse(execFileSync(process.execPath,[fileURLToPath(cli),'auth','token','--json'],{encoding:'utf8',stdio:['ignore','pipe','pipe']})).token;
if(!token)throw Error('Wrangler login required.');
async function call(path,body,method=body?'POST':'GET'){
 let res=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+path,{method,headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:body?JSON.stringify(body):undefined,redirect:'error'});
 const v=await res.json();
 if(!res.ok||!v.success)throw Error('Cloudflare status '+res.status+' ('+v.errors?.map(e=>e.code).join(',')+') at '+path.split('?')[0]);
 return v.result;
}
async function hidden(){
 if(!process.stdin.isTTY)throw Error('A private terminal input is required.');
 process.stdin.setRawMode(true);process.stdin.setEncoding('utf8');process.stderr.write('Ready for private migration input.\n');
 try{return await new Promise((resolve,reject)=>{let raw='';const handler=s=>{raw+=s;if(raw.includes('\x03')||raw.length>1500000){process.stdin.off('data',handler);reject(Error('Input cancelled or too large.'));return}
 if(/[\r\n]/.test(raw)){process.stdin.off('data',handler);try{resolve(JSON.parse(raw.trim()))}catch{reject(Error('Incomplete migration input.'))}}};process.stdin.on('data',handler);process.stdin.resume()})}
 finally{process.stdin.setRawMode(false);process.stdin.pause()}
}
const sum=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
async function run(){
 if(mode==='preview'){
   if(c.account_id!==account)throw Error('Wrong destination account');
   const s=await hidden();if(!/^[a-f0-9]{64}$/.test(s.key)||!(s.until>Date.now())||!s.game?.finished||s.game?.names?.length!==12)throw Error('Invalid presentation copy');
   const digest=createHash('sha256').update(s.key).digest('hex');
   await call('/workers/scripts/'+c.name+'/secrets',{name:'RESULT_PREVIEW',type:'secret_text',text:JSON.stringify({digest,until:s.until,game:s.game})},'PUT');
   console.log('Presentation installed');return;
 }
 if(mode==='subdomain'){
  const requested=process.argv[4];if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(requested??''))throw Error('Invalid subdomain');
  let exists=null;try{exists=(await call('/workers/subdomain')).subdomain}catch(e){if(!e.message.includes('status 404'))throw e}
  if(exists&&exists!==requested)throw Error('Account already uses a subdomain; refusing to change it.');
  if(!exists)await call('/workers/subdomain',{subdomain:requested},'PUT');
  const check=await call('/workers/subdomain');if(check.subdomain!==requested)throw Error('Subdomain verification failed');
  console.log(JSON.stringify({subdomain:check.subdomain}));return;
 }
 if(mode==='check'){
   const scripts=await call('/workers/scripts'),dbs=await call('/d1/database?name='+encodeURIComponent(c.d1_databases[0].database_name));let subdomain;
   try{subdomain=(await call('/workers/subdomain')).subdomain}catch(e){if(!String(e.message).includes('404'))throw e;subdomain=null}
   console.log(JSON.stringify({workerExists:scripts.some(s=>s.id===c.name),databaseExists:dbs.some(d=>d.name===c.d1_databases[0].database_name),subdomain}));return;
 }
 if(!['import','verify'].includes(mode))throw Error('Unknown action');
 if(account!==c.account_id||!/^[\da-f-]{36}$/i.test(c.d1_databases[0].database_id??''))throw Error('A verified target database is required.');
 const data=await hidden(),db='/d1/database/'+c.d1_databases[0].database_id+'/query',q=async(sql,params=[])=>{const res=await call(db,{sql,params});if(!res?.[0]?.success)throw Error('D1 query failed');return res[0].results};
 const cols={admin:['id','salt','verifier'],events:['id','ticket','version','data','created']};
 if(!Array.isArray(data.admin)||data.admin.length!==1||!Array.isArray(data.events)||!data.events.length)throw Error('Incomplete source');
 for(let table of ['admin','events']){
  const fields=cols[table],expected=data[table];
  for(let row of expected)if(fields.some(x=>row[x]==null))throw Error('Incomplete row');
  if(table==='admin'&&expected.some(r=>!(/^[\da-f]{64}$/.test(r.salt)&&/^[\da-f]{64}$/.test(r.verifier))))throw Error('Incomplete administrator verifier');
  if(table==='events'&&expected.some(r=>!(/^[\da-f]{64}$/.test(r.ticket)&&/^[\da-f]{64}$/.test(r.id))||JSON.parse(r.data).names.length!==12))throw Error('Incomplete event');
  const remote=await q('select '+fields.join(',')+' from '+table);
  const rowHash=r=>sum(fields.map(k=>r[k]));
  if(remote.some(r=>!expected.some(src=>src.id===r.id&&rowHash(src)===rowHash(r))))throw Error('Destination changed; no overwrite permitted.');
  if(mode==='import')for(const r of expected.filter(x=>!remote.some(y=>y.id===x.id)))await q('insert into '+table+' ('+fields.join(',')+') values ('+fields.map(()=>'?').join(',')+')',fields.map(x=>r[x]));
  const after=await q('select '+fields.join(',')+' from '+table);
  if(after.length!==expected.length||expected.some(r=>!after.find(x=>x.id===r.id&&rowHash(x)===rowHash(r))))throw Error('Source and destination differ.');
 }
 console.log(JSON.stringify({match:true,admin:data.admin.length,events:data.events.length}));
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
