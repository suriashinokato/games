import test from 'node:test';
import assert from 'node:assert/strict';
import {example, finalists, fmt, group, ranked} from '../lib/game.mjs';
import {editSample, restoreSample, serializeSample} from '../lib/sample.mjs';

test('sample corrections reseat later rounds while retaining each player’s scores', () => {
  const game=restoreSample(null);
  const players=group(game.rounds[2],0);
  const entered=[0,-500,38125,102375];
  editSample(game,{op:'score',round:2,table:0,scores:entered});
  const previous=game.rounds[1].order.slice();
  editSample(game,{op:'score',round:0,table:2,scores:[95000,30000,15000,0]});
  assert.notDeepEqual(game.rounds[1].order,previous);
  for(let i=1;i<3;i++)assert.deepEqual(game.rounds[i].order,ranked(game,i));
  assert.deepEqual(players.map(i=>game.rounds[2].scores[i]),entered);
  assert.deepEqual(restoreSample(serializeSample(game)),game);
  assert.equal(fmt(game.rounds[2].scores[players[2]]),'381.25');
  assert.throws(()=>editSample(game,{op:'score',round:3,table:0,scores:entered}));
  assert.throws(()=>editSample(game,{op:'score',round:0,table:0,scores:[0,1,2,1e7]}));
});

test('final results can be corrected and reopened, malformed drafts restore the original sample', () => {
  const game=example();
  for(const round of [2,3]){
    for(const table of [0,1,2])editSample(game,{op:'score',round,table,scores:[10000,20000,50000,60000]});
    editSample(game,{op:'advance',priority:game.rounds[0].order});
  }
  const champion=finalists(game)[0].i;
  editSample(game,{op:'score',round:3,table:0,scores:[55000,30000,29500,25500]});
  assert.notEqual(finalists(game)[0].i,champion);
  assert.deepEqual(restoreSample(serializeSample(game)),game);
  for(const raw of ['{','{}',JSON.stringify({rounds:[[],[],[]],finished:false})]){
    assert.deepEqual(restoreSample(raw),example());
  }
});

test('each sample table uses 140,000 points, invalid edits preserve the previous values',()=>{
  const game=example();
  for(const round of game.rounds.slice(0,2)){
    for(const k of [0,1,2])assert.equal(group(round,k).reduce((t,i)=>t+round.scores[i],0),140000);
  }
  const before=serializeSample(game);
  assert.throws(()=>editSample(game,{op:'score',round:1,table:1,scores:[-5000,0,65000,79999]}),/1点不足/);
  assert.equal(serializeSample(game),before);
  assert.throws(()=>editSample(game,{op:'score',round:1,table:1,scores:[-5000,0,65000,80001]}),/1点超過/);
  const rd=game.rounds[2];rd.scores=Array(12).fill(35000);rd.scores[0]=34000;
  assert.throws(()=>editSample(game,{op:'advance',priority:game.rounds[0].order}),/140,000/);
});
