import {all, change, changePrize, desk, example, fail, ranked, setTableScores} from './game.mjs';

export const sampleStorageKey = 'janboard.sample.scores.v1';

export function serializeSample(game) {
  return JSON.stringify({
    finished: game.finished,
    specialPrizes: game.specialPrizes,
    rounds: game.rounds.map(({scores,priority}) => ({scores,priority}))
  });
}

export function restoreSample(raw) {
  const game = example();
  if (!raw) return game;
  try {
    const data = JSON.parse(raw);
    if (typeof data.finished !== 'boolean' || !Array.isArray(data.rounds) ||
        ![3,4].includes(data.rounds.length) || (data.finished && data.rounds.length !== 4)) return game;
    const result = {...game, rounds:[], finished:data.finished};
    for (const [index,round] of data.rounds.entries()) {
      const complete = index < data.rounds.length - 1 || data.finished;
      const scores = round.scores;
      if (!Array.isArray(scores) || scores.length !== 12 || !scores.every(score =>
        (score === null && !complete) || (Number.isSafeInteger(score) && Math.abs(score) <= 9999999))) return game;
      const order = index ? ranked(result,index) : game.rounds[0].order;
      const next = {order,scores};
      if (complete) {
        const priority = round.priority;
        if (!Array.isArray(priority) || priority.length !== 12 || !all.every(i => priority.includes(i))) return game;
        next.priority = priority;
      }
      result.rounds.push(next);
    }
    if(data.specialPrizes!==undefined){
      if(!Array.isArray(data.specialPrizes)||data.specialPrizes.length>4)return game;
      result.specialPrizes=[];
      for(const entry of data.specialPrizes){
        const round=result.rounds[entry.round];
        if(!round)return game;
        changePrize(result,{...entry,action:'add',table:desk(round,entry.player)},true);
      }
    }
    return result;
  } catch {
    return game;
  }
}

// The caller owns this fresh local copy. Scores stay with their players when
// recalculating later seating after a correction.
export function editSample(game, edit) {
  if (edit.op === 'prize') return changePrize(game,edit,true);
  if (edit.op === 'advance') return change(game,edit);
  if (edit.op !== 'score' || !Number.isInteger(edit.round) || !game.rounds[edit.round]) fail('回戦を選択してください。');
  setTableScores(game.rounds[edit.round],edit.table,edit.scores);
  for (let i=edit.round+1;i<game.rounds.length;i++) game.rounds[i].order=ranked(game,i);
  return game;
}
