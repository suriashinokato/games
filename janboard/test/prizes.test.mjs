import test from 'node:test';
import assert from 'node:assert/strict';
import {all, change, desk, example, group, topScorers} from '../lib/game.mjs';
import {editSample, restoreSample, serializeSample} from '../lib/sample.mjs';

test('first recorded recipients, per-player limits and round rollback',()=>{
 const g=example(),round=2,table=1,players=group(g.rounds[round],table);
 const act=(kind,player,action='add',extra={})=>change(g,{op:'prize',kind,player,action,round,table,...extra});
 act('yakuman',players[0]);
 assert.throws(()=>act('yakuman',players[1]),/先着枠/);
 for(const p of players.slice(0,3))act('white',p);
 assert.throws(()=>act('white',players[0]),/すでに/);
 assert.throws(()=>act('white',players[3]),/先着枠/);
 act('white',players[1],'remove');act('white',players[3]);
 assert.deepEqual(g.specialPrizes.filter(p=>p.kind==='white').map(p=>p.player),[players[0],players[2],players[3]]);
 assert.throws(()=>act('white',players[0],'remove',{table:0}),/卓/);
 assert.deepEqual(restoreSample(serializeSample(g)),g);
 change(g,{op:'back'});
 assert.deepEqual(g.specialPrizes,[]);
 assert.throws(()=>act('white',players[0]),/回戦/);
});

test('highest cumulative score follows all four rounds, awards ties, and updates after sample corrections',()=>{
 const g=example();
 for(const r of g.rounds){r.scores=all.map(()=>35000)}
 for(let round=2;round<4;round++){
  for(let table=0;table<3;table++)change(g,{op:'score',table,scores:[35000,35000,35000,35000]});
  assert.deepEqual(topScorers(g),[]);
  change(g,{op:'advance',priority:all});
 }
 assert.deepEqual(topScorers(g),all.map(player=>({player,score:140000})));
 const player=g.rounds[3].order[0];
 editSample(g,{op:'score',round:3,table:0,scores:[50000,20000,35000,35000]});
 assert.deepEqual(topScorers(g),[{player,score:155000}]);
 const manual={op:'prize',kind:'white',round:3,table:desk(g.rounds[3],player),player,action:'add'};
 assert.throws(()=>change(g,manual),/入力中/);
 editSample(g,manual);
 assert.deepEqual(restoreSample(serializeSample(g)).specialPrizes,g.specialPrizes);
 change(g,{op:'back'});assert.deepEqual(topScorers(g),[]);assert.equal(g.specialPrizes.length,1);
});
