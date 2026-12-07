export const ABC=['A','B','C'], rounds=['予選1回戦','予選2回戦','予選3回戦','決勝戦'];
export const award=[[0,1],[0,2],[1,1],[2,1],[1,2],[2,2]], labels=['優勝','準優勝','総合3位','総合4位','総合5位','総合6位'];
export const all=Array.from({length:12},(_,i)=>i);
export const fmt=v=>v==null?'—':(v/100).toLocaleString('ja-JP',{maximumFractionDigits:2});
export const total=(g,i,n)=>g.rounds.slice(0,n).reduce((s,r)=>s+(r.scores[i]??0),0);
export const desk=(r,i)=>Math.floor(r.order.indexOf(i)/4);
export const group=(r,k)=>r.order.slice(k*4,k*4+4);
export const saved=(r,k)=>group(r,k).every(i=>r.scores[i]!=null);
export const count=r=>ABC.filter((_,k)=>saved(r,k)).length;
export function ranked(g,n,tie){
 const priority=tie??g.rounds[n-1]?.priority??g.rounds[0].order;
 return [...priority].sort((a,b)=>total(g,b,n)-total(g,a,n));
}
export function finalists(g,tie){
 const r=g.rounds[3], p=tie??r.priority??g.rounds[0].order;
 const tables=ABC.map((_,k)=>p.filter(i=>desk(r,i)===k).sort((a,b)=>r.scores[b]-r.scores[a]));
 return [...award.map(([k,j])=>tables[k][j-1]), ...tables.flatMap(t=>t.slice(2))].map((i,j)=>({i,place:tables[desk(r,i)].indexOf(i)+1,title:labels[j]??'対象外'}));
}
export function ties(g){
 const n=g.rounds.length,r=g.rounds[n-1],groups=new Map();
 for(const i of g.rounds[0].order){let key=n===4?desk(r,i)+'_'+r.scores[i]:total(g,i,n); if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i)}
 return [...groups.values()].filter(a=>a.length>1)
}
export function fail(message,status=400){throw Object.assign(new Error(message),{status,publicError:true})}
function clean(s,n){if(typeof s!=='string'||!s.trim()||[...s.trim()].length>n||/[\p{Cc}\p{Cf}]/u.test(s))fail('名前・大会名の文字数や空欄を確認してください。');return s.trim()}
function makeRound(order){return {order,scores:Array(12).fill(null)}}
function shuffle(){const a=[...all];for(let i=11;i>0;i--){const max=256-256%(i+1);let x;do{x=crypto.getRandomValues(new Uint8Array(1))[0]}while(x>=max);const j=x%(i+1);[a[j],a[i]]=[a[i],a[j]]}return a}
export function roster(b){
 const title=clean(b.title,40);
 if(!Array.isArray(b.names)||b.names.length!==12)fail('12人の参加者を登録してください。');
 const names=b.names.map(s=>clean(s,16));if(new Set(names.map(s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,''))).size!==12)fail('同じ名前があります。区別できる名前にしてください。');
 if(typeof b.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(b.date)||!Number.isFinite(Date.parse(b.date))||new Date(b.date).toISOString().slice(0,10)!==b.date)fail('開催日を確認してください。');
 return {title,date:b.date,names}
}
export function create(b){return {...roster(b),rounds:[makeRound(shuffle())],finished:false}}
export const tableTarget = 35000 * 4;
export function scoreError(scores) {
 if (!Array.isArray(scores) || scores.length !== 4 || !scores.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=9999999))
   return '4人の素点を7桁以内の整数で入力してください。';
 const difference = scores.reduce((sum,score)=>sum+score,0) - tableTarget;
 if (difference === 0) return '';
 return Math.abs(difference).toLocaleString('ja-JP')+'点'+(difference<0?'不足':'超過')+'しています。';
}
export function unbalancedTables(round) {
 return ABC.filter((_,k)=>saved(round,k)&&scoreError(group(round,k).map(i=>round.scores[i])));
}
export function setTableScores(round,table,scores){
 if(![0,1,2].includes(table))fail('卓を選択してください。');
 const error=scoreError(scores);
 if(error)fail(error);
 group(round,table).forEach((i,j)=>round.scores[i]=scores[j]);
}
export const prizeTypes = [
 {id:'yakuman',label:'役満賞',limit:1},
 {id:'white',label:'白ポッチ賞',limit:3}
];

export function topScorers(game){
 if(!game.finished)return [];
 const scores=all.map(i=>total(game,i,4));
 const highest=Math.max(...scores);
 return all.filter(i=>scores[i]===highest).map(i=>({player:i,score:highest}));
}

export function changePrize(game,edit,practice=false){
 const {kind,player,table,round,action}=edit;
 const prize=prizeTypes.find(p=>p.id===kind);
 if(!prize||!all.includes(player)||![0,1,2].includes(table)||!Number.isInteger(round)||
    !game.rounds[round]||!group(game.rounds[round],table).includes(player))fail('この回戦の卓と受賞者を確認してください。');
 if(!practice&&(game.finished||round!==game.rounds.length-1))fail('現在入力中の回戦で登録してください。');
 const entries=game.specialPrizes??[];
 const index=entries.findIndex(e=>e.kind===kind&&e.player===player);
 if(action==='remove'){
  if(index<0)fail('この受賞者は登録されていません。');
  game.specialPrizes=entries.filter((_,i)=>i!==index);
 }else if(action==='add'){
  if(index>=0)fail('この方はすでに登録されています。');
  if(entries.filter(e=>e.kind===kind).length>=prize.limit)fail('この賞の先着枠はすべて登録済みです。');
  game.specialPrizes=[...entries,{kind,player,round}];
 }else fail('登録操作を確認してください。');
 return game;
}

export function change(g,b){
 const n=g.rounds.length,r=g.rounds[n-1];
 if(b.op==='prize')return changePrize(g,b);
 if(b.op==='roster'){Object.assign(g,roster(b));return g}
 if(b.op==='back'){
   if(g.finished)g.finished=false;
   else if(n>1){
    g.rounds.pop();
    if(g.specialPrizes)g.specialPrizes=g.specialPrizes.filter(e=>e.round<n-1);
   }else fail('最初の回戦です。');
   delete g.rounds.at(-1).priority;return g
 }
 if(g.finished)fail('終了した大会です。');
 if(b.op==='score'){
  setTableScores(r,b.table,b.scores);
 }else if(b.op==='advance'){
  if(count(r)!==3)fail('3卓分の入力が必要です。');
  const invalid=unbalancedTables(r);
  if(invalid.length)fail(invalid.map(a=>a+'卓').join('・')+'の合計を140,000点に修正してください。');
  if(!Array.isArray(b.priority)||b.priority.length!==12||new Set(b.priority).size!==12||!b.priority.every(i=>all.includes(i)))fail('同点順を確認してください。');
  r.priority=b.priority;
  if(n===4)g.finished=true;else g.rounds.push(makeRound(ranked(g,n)));
 }else fail('操作を確認してください。');
 return g
}
export function example(){
 const g={title:'サンプル大会',date:'2026-11-29',names:['佐藤 健一','鈴木 美咲','高橋 直人','田中 和也','伊藤 優子','渡辺 誠','山本 翔太','中村 恵','小林 修','加藤 由美','吉田 拓也','山田 真紀'],rounds:[makeRound([0,4,8,10,3,1,6,11,7,5,2,9])],finished:false};
 for(const vals of [[508,462,436,415,392,354,301,338,285,272,215,222],[425,396,371,208,402,347,285,366,411,364,346,279]]){
 g.rounds.at(-1).scores=vals.map(x=>x*100);change(g,{op:'advance',priority:g.rounds[0].order})
 }return g
}
