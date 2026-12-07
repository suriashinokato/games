import {create,change,fail} from './game.mjs';
import {listTournaments, getTournament, tournamentForRecord} from './directory.mjs';
const hex=a=>Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('');
const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const bytes=s=>new TextEncoder().encode(s);
const hash=async x=>hex(await crypto.subtle.digest('SHA-256',bytes(x)));
async function derive(password,salt){
 let value=bytes(password);
 for(let i=0;i<6;i++){
  const key=await crypto.subtle.importKey('raw',value,'PBKDF2',false,['deriveBits']);
  value=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes(salt+':'+i),iterations:100000,hash:'SHA-256'},key,256));
 }return hex(value)
}
const equal=(a,b)=>{let diff=a.length^b.length;for(let j=0;j<a.length;j++)diff|=a.charCodeAt(j)^b.charCodeAt(j);return diff===0};
function editorScope(entry) {
  return 'edition-editor-v2:' + entry.number + ':' + entry.date;
}
async function countAttempt(sql,id,now) {
  const result=await sql(`insert into attempts (id,n,expiry) values (?,1,?)
    on conflict(id) do update set n=case when expiry<=? then 1 else n+1 end,
    expiry=case when expiry<=? then excluded.expiry else expiry end returning n`,
    id,now+900000,now,now).first();
  return result.n;
}
const name='__Host-janboard-v2';
const valid=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const reply=(data,status=200,cookie)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...(cookie!=null?{'Set-Cookie':name+'='+cookie+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(cookie?1800:0)}:{})}});
const conflict=()=>fail('他の画面で更新されました。閉じて最新の内容を確認してください。',409);
async function parse(req){
 const reader=req.body?.getReader();if(!reader)fail('入力がありません。');
 let s='',len=0;const d=new TextDecoder();
 while(true){const {value,done}=await reader.read();if(done)break;len+=value.length;if(len>8192){await reader.cancel();fail('入力が長すぎます。',413)}s+=d.decode(value,{stream:true})}
 let b;try{b=JSON.parse(s+d.decode())}catch{fail('入力を確認してください。')}
 if(!b||typeof b!=='object'||Array.isArray(b))fail('入力を確認してください。');return b
}
function view(r,owner){return r?{...JSON.parse(r.data),version:r.version,...(owner?{id:r.id}:{})}:null}
export async function api(req,env){
 try{
 const h=req.headers;
 if(req.method!=='POST')fail('操作を確認してください。',405);
 if(h.get('X-Board')!=='1'||h.get('content-type')?.split(';')[0]!=='application/json'||(h.get('origin')!==(env.BOARD_ORIGIN||new URL(req.url).origin))||h.get('sec-fetch-site')==='cross-site')fail('この画面から操作できません。大会ページを開き直してください。',403);
 const b=await parse(req),{op}=b,db=env.DB,sql=(q,...v)=>db.prepare(q).bind(...v),now=Date.now();
 if(op==='directory')return reply({tournaments:await listTournaments(db)});
 // Presentation copy supplied separately from live tournament data.
 if(typeof b.ticket==='string' && b.ticket.startsWith('preview=')){
   if(op!=='read')fail('紹介ページは閲覧専用です。',403);
   const key=b.ticket.slice(8), config=env.RESULT_PREVIEW?JSON.parse(env.RESULT_PREVIEW):null;
   if(!config||!valid(key)||!(Number(config.until)>now)||!equal(await hash(key),config.digest))fail('紹介リンクは無効か、有効期限が終了しています。',404);
   return reply({game:{...config.game,previewUntil:config.until},owner:false,admin:false});
 }
 if(op==='read'&&b.ticket!=null){
   const r=valid(b.ticket)?await sql('select data,version from events where ticket=?',b.ticket).first():null;
   if(!r)fail('閲覧リンクが無効です。主催者から最新のリンクを受け取ってください。',404);
   return reply({game:view(r,false),owner:false,admin:false});
 }
 // Reuse the sole administrator's verifier, including a pre-existing password.
 const a=await sql('select * from admin order by rowid limit 1').first();
 const uid=a?.id??'master',scope='password-only-v2:'+uid;
 const cookie=h.get('Cookie')?.match(/(?:^|;\s*)__Host-janboard-v2=([a-f0-9]{64})(?:;|$)/)?.[1],sid=cookie?await hash(cookie):'';
 const auth=sid?await sql('select uid,expiry from sessions where id=? and expiry>?',sid,now).first():null;
 const session=!!a && auth?.uid===scope;
 const isEditor=entry=>!!entry?.scheduled_date && !entry.read_only && auth?.uid===editorScope(entry);
 if(op==='editorLogin'){
   const entry=await getTournament(db,b.edition);
   if(entry.read_only || !entry.scheduled_date)
     fail('この大会は管理者入力を受け付けていません。',403);
   const prefix=env.TOURNAMENT_PASSWORD_PREFIX;
   if(typeof prefix!=='string'||!prefix)fail('大会パスワードを設定してください。',503);
   const client='editor:'+entry.number+':'+await hash((h.get('cf-connecting-ip')??'default')+':'+entry.number);
   if(await countAttempt(sql,client,now)>8)fail('試行回数の上限です。15分後にお試しください。',429);
   const expected=prefix+entry.date.replaceAll('-','');
   if(typeof b.password!=='string'||b.password.length!==expected.length||!equal(b.password,expected))
     fail('パスワードが違います。',401);
   if(session)return reply({});
   const raw=token();
   await db.batch([sql('delete from sessions where expiry<=?',now),sql('delete from attempts where id=?',client),
     sql('insert into sessions(id,uid,expiry) values (?,?,?)',await hash(raw),editorScope(entry),now+1800000)]);
   return reply({},200,raw);
 }
 const get=()=>valid(b.id)?sql('select * from events where id=?',b.id).first():null;
 if(op==='read' && b.edition!=null){
   const entry=await getTournament(db,b.edition);
   const canEdit=!entry.read_only && (session || isEditor(entry));
   const record=await sql('select id, data, version from events where id=?',entry.event_id).first();
   if(!record && entry.read_only)fail('この大会記録は見つかりません。',404);
   return reply({game:view(record,canEdit),edition:entry.number,readOnly:!!entry.read_only,
     admin:canEdit,owner:canEdit,master:canEdit&&session,date:entry.date,dedicated:!!entry.scheduled_date,setup:!a,...(canEdit?{remaining:auth.expiry-now}:{})});
 }
 if(op==='read'){
   if(valid(b.id)){
     const listed=await sql('select number from tournament_directory where event_id=?',b.id).first();
     if(listed)return reply({edition:listed.number,game:null,admin:false,owner:false});
   }
   if(!session)return reply({game:null,owner:false,admin:false,setup:!a});
   if(b.management)return reply({game:null,admin:true,owner:true,setup:false,remaining:auth.expiry-now});
   const r=b.id?await get():await sql('select * from events order by created desc limit 1').first();
   const slot=r?await sql('select number,read_only from tournament_directory where event_id=?',r.id).first():null;
   return reply({game:view(r,true),edition:slot?.number,readOnly:!!slot?.read_only,owner:true,setup:!a,admin:session,remaining:auth.expiry-now})
 }
 if(op==='logout'){await sql('delete from sessions where id=?',sid).run();return reply({},200,'')}
 if(['setup','login','password'].includes(op)){
   if(op==='setup' && (a || !valid(b.bootstrap) || !valid(env.SETUP_HASH) || !(Number(env.SETUP_UNTIL)>now) || !equal(await hash(b.bootstrap),env.SETUP_HASH)))fail('初回設定リンクが無効か、期限切れです。',403);
   if((op==='setup'&&a)||(op!=='setup'&&!a))conflict();
   if(op==='password'&&!session)fail('再ログインしてください。',401);
   if(typeof b.password!=='string'||b.password.length>128||!b.password)fail('パスワードを入力してください。');
   const next=op==='password'?b.next:b.password;
   if(op!=='login'&&(typeof next!=='string'||[...next.trim()].length<12||next.length>128))fail('パスワードは12〜128文字で設定してください。');
   const client='client:'+await hash((h.get('cf-connecting-ip')??'default')+(a?.salt??''));
   if(await countAttempt(sql,'master-global',now)>48||await countAttempt(sql,client,now)>8)fail('試行回数の上限です。15分後にお試しください。',429);
   if(a&&!equal(await derive(b.password,a.salt),a.verifier))fail('パスワードが違います。',401);
   let verifier=a?.verifier;const q=[];
   if(op!=='login'){
    const salt=token();verifier=await derive(next,salt);
    if(a)q.push(sql('update admin set salt=?,verifier=? where id=? and verifier=?',salt,verifier,uid,a.verifier),sql('delete from sessions'));
    else q.push(sql('insert into admin (id,salt,verifier) select ?,?,? where not exists (select 1 from admin) on conflict do nothing',uid,salt,verifier));
   }
   const raw=token();q.push(sql('delete from sessions where expiry<=?',now),sql('delete from attempts where id=? or expiry<=?',client,now),sql('insert into sessions (id,uid,expiry) select ?,?,? where exists (select 1 from admin where id=? and verifier=?)',await hash(raw),scope,now+1800000,uid,verifier));
   const res=await db.batch(q);if(!res.at(-1).meta.changes)conflict();
   return reply({},200,raw);
 }
 if(!auth)fail('管理者認証が必要です。再ログインしてください。',401);
 if(op==='list'&&session)return reply({items:(await sql("select id,json_extract(data,'$.title') as title,json_extract(data,'$.date') as date from events order by created desc").all()).results});
 const slot=op==='registerTournament'?await getTournament(db,b.edition):valid(b.id)?await tournamentForRecord(db,b.id):null;
 if(!session && (!isEditor(slot)||!['registerTournament','score','prize','roster','advance','back'].includes(op)))fail('この操作の権限がありません。',403);
 if(slot?.read_only)fail('確定した大会は閲覧専用です。',403);
 if(op==='registerTournament'){
   const game=create({...b,date:slot.scheduled_date??b.date,title:'第'+slot.number+'回 麻雀大会'});
   game.updated=now;
   const record=await sql('insert into events(id,ticket,version,data,created) values (?,?,1,?,?) on conflict(id) do nothing returning id,version,data',slot.event_id,token(),JSON.stringify(game),now).first();
   if(!record)conflict();
   return reply({game:view(record,true)});
 }
 if(op==='create'){
   if(slot)fail('大会一覧から参加者を登録してください。',409);
   if(!valid(b.id))fail('登録をやり直してください。');
   const game=create(b);game.updated=now;
   const r=await sql('insert into events(id,ticket,version,data,created) values (?,?,1,?,?) on conflict(id) do nothing returning *',b.id,token(),JSON.stringify(game),now).first();
   if(!r)conflict();return reply({game:view(r,true)})
 }
 const r=await get();if(!r)fail('大会を選択してください。',404);
 if(b.version!==r.version)conflict();
 if(op==='share')return reply({ticket:r.ticket});
 if(op==='roster' && isEditor(slot) && b.date!==slot.date)fail('開催日の変更は主催者が行ってください。',403);
 const g=JSON.parse(r.data);if(op!=='rotate')change(g,slot&&op==='roster'?{...b,title:'第'+slot.number+'回 麻雀大会'}:b);g.updated=now;
 const updated=await sql('update events set data=?,ticket=?,version=version+1 where id=? and version=? returning *',JSON.stringify(g),op==='rotate'?token():r.ticket,b.id,r.version).first();if(!updated)conflict();
 return reply({game:view(updated,true),...(op==='rotate'?{ticket:updated.ticket}:{})});
 }catch(e){return reply({error:e.publicError?e.message:'処理に失敗しました。通信状態を確認して再度お試しください。'},e.publicError?e.status:500)}
}
