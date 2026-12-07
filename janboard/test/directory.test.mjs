import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {api} from '../lib/api.mjs';
import {example} from '../lib/game.mjs';
import redirect from '../worker/legacy-redirect.mjs';

test('public directory, immutable archive and password-only registration', async () => {
  const store = new DatabaseSync(':memory:');
  for (const file of ['0001_board', '0002_tournament_directory','0003_tournament_access']) {
    store.exec(readFileSync(new URL('../migrations/'+file+'.sql',import.meta.url),'utf8'));
  }
  const DB = {prepare(query) {
    const stmt = store.prepare(query);
    const bind = (...args) => ({
      first: () => stmt.get(...args) ?? null,
      all: () => ({results:stmt.all(...args)}),
      run: () => ({meta:stmt.run(...args)})
    });
    return {...bind(),bind};
  },batch: requests => requests.map(q => q.run())};
  const origin = 'https://example.invalid';
  const bootstrap = '3'.repeat(64);
  const testPrefix = 'fixture-';
  const env = {DB,TOURNAMENT_PASSWORD_PREFIX:testPrefix,SETUP_HASH:createHash('sha256').update(bootstrap).digest('hex'),SETUP_UNTIL:Date.now()+60000};
  async function call(op, data={}, cookie='') {
    const result = await api(new Request(origin+'/api/board', {method:'POST', headers:{
      'content-type':'application/json','x-board':'1',origin,cookie
    }, body:JSON.stringify({op,...data})}), env);
    return {status:result.status, data:await result.json(), cookie:result.headers.get('set-cookie')?.split(';')[0]};
  }
  const ids = store.prepare('SELECT number,event_id FROM tournament_directory ORDER BY number').all().map(s=>s.event_id);
  const game = example();
  game.finished = true;
  const record = store.prepare('INSERT INTO events(id,ticket,version,data,created) VALUES(?,?,1,?,?)');
  record.run(ids[0], '4'.repeat(64), JSON.stringify(game), 1);
  record.run('5'.repeat(64), '6'.repeat(64), JSON.stringify({...game,title:'非公開'}), 2);
  const linkKey = 'c'.repeat(64);
  const digest = createHash('sha256').update(linkKey).digest('hex');
  const day = '2027-02-14';
  store.prepare('UPDATE tournament_access SET scheduled_date=?,link_digest=? WHERE number=74').run(day,digest);
  const editorLogin = {edition:74,password:testPrefix+day.replaceAll('-','')};
  const roster = {edition:74, names:Array.from({length:12}, (_,i) => '選手'+(i+1)),title:'任意名',date:'2027-01-10'};
  const list = async () => (await call('directory')).data.tournaments;
  const entries = await list();
  assert.deepEqual(entries.map(t => [t.number,t.status]),[[74,'pending'],[73,'finished']]);
  assert.deepEqual(Object.keys(entries[0]).sort(),['date','number','readOnly','status']);
  assert.equal((await call('read',{edition:73})).data.game.id,undefined);
  assert.equal((await call('read',{edition:73})).data.readOnly,true);
  assert.equal((await call('read',{id:ids[0]})).data.edition,73);
  assert.equal((await call('read',{id:'5'.repeat(64)})).data.game,null);
  assert.equal((await call('read',{edition:74})).data.game,null);
  assert.equal((await call('read',{edition:75})).status,404);
  assert.equal((await call('registerTournament',roster)).status,401);
  const password = 'test-only-fixture-pass';
  const auth = await call('setup',{password,bootstrap});
  assert.equal(auth.status,200);
  const cookie = (await call('login',{password})).cookie;
  assert.ok(cookie);
  assert.equal((await call('read',{edition:73},cookie)).data.admin,false);
  for (const op of ['score','advance','back','roster','rotate','create','prize','registerTournament']) {
    assert.equal((await call(op,{id:ids[0],edition:73,version:1},cookie)).status,403,op);
  }
  assert.equal((await call('create',{...roster,id:ids[1]},cookie)).status,409);
  assert.equal(entries[0].date,day);
  assert.equal((await call('editorLogin',{edition:74})).status,401);
  assert.equal((await call('editorLogin',{...editorLogin,password:'invalid'})).status,401);
  assert.equal((await call('editorLogin',{...editorLogin,edition:73})).status,403);
  delete env.TOURNAMENT_PASSWORD_PREFIX;
  assert.equal((await call('editorLogin',{edition:74,password:day.replaceAll('-','')})).status,503);
  env.TOURNAMENT_PASSWORD_PREFIX=testPrefix;
  assert.equal((await call('editorLogin',{edition:74,password:'old-'+day.replaceAll('-','')})).status,401);
  const editor = await call('editorLogin',editorLogin);
  assert.equal(editor.status,200);
  assert.equal((await call('read',{edition:74},editor.cookie)).data.admin,true);
  const authorized = await call('read',{edition:74,editorPage:true},editor.cookie);
  assert.equal(authorized.data.admin,true);
  assert.equal(authorized.data.master,false);
  assert.equal(JSON.stringify(authorized.data).includes(digest),false);
  for(const op of ['list','create','rotate','score','prize']){
    assert.equal((await call(op,{id:'5'.repeat(64),version:1},editor.cookie)).status,403);
  }
  assert.equal((await call('read',{id:'5'.repeat(64)},editor.cookie)).data.game,null);
  assert.equal((await call('password',{password},editor.cookie)).status,401);
  assert.equal((await call('registerTournament',{...roster,edition:73},editor.cookie)).status,403);
  const registered = await call('registerTournament',roster,editor.cookie);
  assert.equal(registered.data.game.date,day);
  assert.equal(registered.status,200);
  assert.equal(registered.data.game.id,ids[1]);
  assert.equal(registered.data.game.title,'第74回 麻雀大会');
  assert.equal((await call('registerTournament',roster,cookie)).status,409);
  const params = {id:ids[1],table:0,scores:[29000,31000,38000,42000],version:1};
  assert.equal((await call('score',params)).status,401);
  for(const [scores,reason] of [[[-5000,0,65000,79999],'1点不足'],[[-5000,0,65000,80001],'1点超過']]){
    const bad=await call('score',{...params,scores},editor.cookie);
    assert.equal(bad.status,400);
    assert.ok(bad.data.error.includes(reason));
  }
  const signed=[-5000,0,65000,80000];
  assert.equal((await call('score',{...params,scores:signed},editor.cookie)).status,200);
  const live = (await call('read',{edition:74})).data;
  assert.equal(live.game.id,undefined);
  assert.deepEqual(live.game.rounds[0].scores.filter(Number.isFinite).sort((a,b)=>a-b),[-5000,0,65000,80000]);
  assert.equal((await list())[0].status,'active');
  assert.equal((await call('roster',{...roster,id:ids[1],version:2},editor.cookie)).status,403);
  assert.equal((await call('roster',{...roster,id:ids[1],version:2},cookie)).status,200);
  assert.equal((await call('read',{edition:74,editorPage:true},editor.cookie)).data.admin,false);
  assert.equal((await call('editorLogin',editorLogin)).status,401);
  const updatedPassword = testPrefix+roster.date.replaceAll('-','');
  const newer = await call('editorLogin',{...editorLogin,password:updatedPassword});
  assert.equal(newer.status,200);
  const claim={id:ids[1],version:3,round:0,table:0,player:registered.data.game.rounds[0].order[0],kind:'white',action:'add'};
  assert.equal((await call('prize',claim)).status,401);
  assert.equal((await call('prize',claim,newer.cookie)).status,200);
  assert.equal((await call('prize',claim,newer.cookie)).status,409);
  assert.equal((await call('read',{edition:74})).data.game.specialPrizes[0].player,claim.player);
  assert.equal((await call('logout',{},newer.cookie)).status,200);
  assert.equal((await call('read',{edition:74,editorPage:true},newer.cookie)).data.admin,false);
  store.prepare('UPDATE tournament_access SET link_digest=NULL WHERE number=74').run();
  assert.equal((await call('editorLogin',{edition:74,password:updatedPassword})).status,200);
  for (let i=0;i<8;i++) assert.equal((await call('editorLogin',{edition:74,password:'incorrect'})).status,401);
  assert.equal((await call('editorLogin',{edition:74,password:updatedPassword})).status,429);
  store.close();
});

test('old hostname preserves destination path and query and does not forward writes', async () => {
  const old = 'https://janboard-73.taikai-k7m.workers.dev';
  const response = redirect.fetch(new Request(old+'/?record=fixture'));
  assert.equal(response.status,308);
  assert.equal(response.headers.get('location'),'https://janboard.taikai-k7m.workers.dev/?record=fixture');
  assert.equal(redirect.fetch(new Request(old+'/api/board',{method:'POST'})).status,409);
});
