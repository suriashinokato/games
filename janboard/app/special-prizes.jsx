import {useState} from 'react';
import {CircleDot, Sparkles, Trophy} from 'lucide-react';
import {fmt, group, prizeTypes, topScorers} from '../lib/game.mjs';
import './special-prizes.css';

function Recipients({names,entries,ordered=false,empty}){
 if(!entries.length)return <span className="prizeEmpty">{empty}</span>;
 return <ul className="recipientList">{entries.map((entry,index)=><li key={entry.player}>
  {ordered&&<span className="prizeOrdinal" aria-label={'先着'+(index+1)+'人目'}>{index+1}</span>}
  <strong>{names[entry.player]}</strong>{entry.score!=null&&<span className="prizeValue">累計 {fmt(entry.score)}</span>}
 </li>)}</ul>;
}

export function SpecialPrizes({game}){
 const entries=game.specialPrizes??[];
 const highest=topScorers(game);
 const empty=game.finished?'記録なし':'未登録';
 return <section className="specialPrizes" aria-label="特別賞">
  <h2>特別賞</h2>
  <div className="prizeGrid">
   <div className="prizeItem"><h3><Sparkles size={16} aria-hidden/><span className="prizeLabel">役満賞</span> <small>先着1名</small></h3>
    <Recipients names={game.names} entries={entries.filter(e=>e.kind==='yakuman')} empty={empty}/></div>
   <div className="prizeItem"><h3><Trophy size={16} aria-hidden/><span className="prizeLabel">最多得点賞</span></h3>
    <Recipients names={game.names} entries={highest} empty="決勝確定後に発表"/></div>
   <div className="prizeItem"><h3><CircleDot size={16} aria-hidden/><span className="prizeLabel">白ポッチ賞</span> <small>先着3名</small></h3>
    <Recipients names={game.names} entries={entries.filter(e=>e.kind==='white')} ordered empty={empty}/></div>
  </div>
 </section>;
}

export function PrizeEntry({game,round,table,onEdit,notice}){
 const [kind,setKind]=useState('yakuman');
 const [selected,select]=useState('');
 const [removing,setRemoving]=useState(null);
 const prize=prizeTypes.find(p=>p.id===kind);
 const entries=(game.specialPrizes??[]).filter(e=>e.kind===kind);
 const players=group(game.rounds[round],table);
 const available=players.filter(i=>!entries.some(e=>e.player===i));
 const full=entries.length>=prize.limit;
 const submit=(action,player)=>{
  onEdit({kind,player,action,round,table});
  select('');setRemoving(null);
 };
 return <details className="prizeEntry">
  <summary>特別賞を記録</summary>
  <p>受賞した時点で登録してください。先着順は大会全体の登録順です。</p>
  <label>賞の種類<select aria-label="賞の種類" value={kind} onChange={e=>{setKind(e.target.value);select('');setRemoving(null)}}>
   {prizeTypes.map(p=><option key={p.id} value={p.id}>{p.label}（先着{p.limit}名）</option>)}</select></label>
  {!!entries.length&&<ol className="prizeRegister">{entries.map(e=><li key={e.player}><div className="registeredRecipient">
   <span>{game.names[e.player]}</span>
   {players.includes(e.player)&&(removing===e.player?<span>
    <button type="button" onClick={()=>submit('remove',e.player)}>取消を確定</button>
    <button type="button" onClick={()=>setRemoving(null)}>戻る</button>
   </span>:<button type="button" onClick={()=>setRemoving(e.player)}>取消</button>)}
  </div></li>)}</ol>}
  {full?<p>先着{prize.limit}名の登録が完了しました。</p>:<>
   <label>この卓の受賞者<select aria-label="この卓の受賞者" value={selected} onChange={e=>select(e.target.value)}>
    <option value="">選手を選択</option>{available.map(i=><option value={i} key={i}>{game.names[i]}</option>)}
   </select></label>
   <button className="registerPrize" type="button" disabled={selected===''||!available.includes(Number(selected))} onClick={()=>submit('add',Number(selected))}>受賞を登録</button>
  </>}
  {notice&&<p role="status">{notice}</p>}
 </details>;
}
