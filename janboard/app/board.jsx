'use client';
import {useState,useRef,useEffect} from 'react';
import PlayRules from './play-rules';
import {SpecialPrizes, PrizeEntry} from './special-prizes';
import {ResultAward, awardTone} from './result-award';
import {ScrollText,LockKeyhole,CalendarDays,UsersRound,Layers3,Trophy,LayoutDashboard,TableProperties,BookOpen,Check,Grid2X2,RefreshCw,Info,ChevronRight,X,Plus,Share2,Copy,Settings2,UserRound,Eye,History,LogOut,KeyRound,SquarePen} from 'lucide-react';
import {all,ABC,rounds,award,labels,fmt,total,desk,group,saved,count,ranked,finalists,ties,example,tableTarget,scoreError,unbalancedTables} from '../lib/game.mjs';
import {editSample, restoreSample, sampleStorageKey, serializeSample} from '../lib/sample.mjs';
const sample=example(),tabs=['大会ボード','成績一覧','大会ルール','対局ルール'],icons=[LayoutDashboard,TableProperties,BookOpen,ScrollText];
const ruleTabPaths={2:'tournament-rules',3:'rules'};
function tabFromUrl() {
 const name=new URLSearchParams(location.search).get('tab');
 return Object.keys(ruleTabPaths).map(Number).find(index=>ruleTabPaths[index]===name) ?? 0;
}
const date=d=>d.replace(/-/g,'.')+'（'+'日月火水木金土'[new Date(d).getUTCDay()]+'）';
const today=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
export async function api(b){
 const r=await fetch('/api/board',{method:'POST',headers:{'Content-Type':'application/json','X-Board':'1'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(b),signal:AbortSignal.timeout(15000)});
 let v;try{v=await r.json()}catch{throw Error('大会ページを開き直してください。')}
 if(!r.ok)throw Object.assign(Error(v.error||'通信に失敗しました。'),{status:r.status});return v
}
function checkScoreInputs(values){
 const parsed=values.map(s=>/^-?\d{1,7}$/.test(s)?Number(s):null);
 const complete=parsed.every(n=>n!==null);
 const invalid=values.some((s,i)=>s!==''&&s!=='-'&&parsed[i]===null);
 const error=scoreError(parsed);
 return {error,invalid,complete,total:parsed.reduce((sum,n)=>sum+(n??0),0)};
}
function AdvanceButton({round,onClick}){
 const entered=count(round),invalid=unbalancedTables(round);
 const label=invalid.length?invalid.map(a=>a+'卓').join('・')+'の合計を修正':
  entered===3?'確定内容を確認':entered+'/3 卓 入力済み';
 return <button className="primary" disabled={entered!==3||invalid.length>0} onClick={onClick}>{label}</button>;
}
function Panel({icon:I,en,title,aside,children,className}){return <section className={className?'panel '+className:'panel'}><div className="panelHead"><span className="ibox"><I size={22}/></span><div><small>{en}</small><h2>{title}</h2></div>{aside&&<div className="aside">{aside}</div>}</div>{children}</section>}
function Modal({title,close,children,busy}){const d=useRef(null);useEffect(()=>{const x=d.current;x.showModal();document.body.style.overflow='hidden';return()=>{x.close();document.body.style.overflow=''}},[]);return <dialog ref={d} onCancel={e=>{e.preventDefault();if(!busy)close()}} aria-label={title}><div className="modalHead"><h2>{title}</h2><button disabled={busy} aria-label="閉じる" onClick={close}><X/></button></div>{children}</dialog>}
function Rules() {
 return <Panel icon={BookOpen} en="TOURNAMENT RULES" title="大会ルール"><article className="tournamentRules">
  <h3>予選から決勝までの卓組み</h3>
  <p>参加者は12人。A・B・Cの各卓に4人ずつ分かれ、全員が予選を3回、決勝を1回打ちます。</p>
  <p>予選1回戦の卓は、抽選で引いた番号で決まります。予選2回戦からは、それまでの素点の合計で卓を組みます。決勝も同じ組み方です。</p>
  <table className="ruleTable" aria-label="各回の卓の決め方">
   <thead><tr><th scope="col">卓</th><th scope="col">初回の抽選番号</th><th scope="col">2回戦以降の累計順位</th></tr></thead>
   <tbody>{ABC.map((table,i) => <tr key={table}><th scope="row">{table}卓</th><td>{i*4+1}〜{i*4+4}番</td><td>{i*4+1}〜{i*4+4}位</td></tr>)}</tbody>
  </table>
  <h3>成績表の読み方</h3>
  <p>半荘を終えたときの持ち点（素点）を100で割って表示します。たとえば、38,100点なら「381」、マイナス1,200点なら「−12」です。0点は「0」、未入力の欄は「—」で示します。</p>
  <p>集計には素点だけを使います。順位点を足したり、基準点を引いたりすることはありません。累計順位は各回の結果が確定するたびに更新します。</p>
  <h3>決勝の順位と表彰</h3>
  <p>決勝では、その半荘の素点で各卓の順位が決まります。各卓の上位2人が表彰の対象です。</p>
  <div className="awards">{award.map(([table,place],i) => <div key={labels[i]}><strong>{labels[i]}</strong><span>{ABC[table]}卓 {place}位</span></div>)}</div>
  <p>各卓で3位・4位になった選手の成績欄には、卓内順位と全4回の累計点を表示します。</p>
  <h3>同点のとき</h3>
  <p>予選では累計点、決勝では同じ卓の素点を比べます。同点なら、成績表には初回の抽選番号が小さい選手から順に表示します。管理者が大会の取り決めに沿って同点者の順位を確認し、その回の結果を確定します。</p>
  <h3>特別賞</h3>
  <p>役満賞は先着1人、白ポッチ賞は先着3人です。受賞者が決まるたびに管理者が記録します。</p>
  <p>最多得点賞は、全4回の累計点が最も高い選手に贈ります。最高点に複数の選手が並んだときは、その全員が受賞します。</p>
 </article></Panel>;
}
const titles={sampleTables:'点数を入力・修正',sampleReset:'サンプルの点数を戻す',auth:'管理者認証',manage:'大会管理',new:'新しい大会',roster:'登録情報を編集',score:'素点を入力',advance:'回戦の確定',back:'確定を取り消す',list:'大会を切り替え',share:'参加者用の閲覧リンク',rotate:'閲覧リンクを再発行',password:'パスワード変更',person:'個人成績',table:'卓の詳細'};
function rows(g,n,final){return final?finalists(g):ranked(g,n).map(i=>({i}))}
export default function Board({edition=null, samplePage=false, managerPage=false, editorPage=false}){
 const [st,S]=useState({}),[ready,R]=useState(false),[error,E]=useState(''),[tab,T]=useState(0),[pick,P]=useState(null),[m,M]=useState(null),[err,F]=useState(''),[busy,B]=useState(false),[toast,Z]=useState(''),[refreshing,RF]=useState(false),[viewer,V]=useState(false),[invalid,IV]=useState(false);
 const bootstrap=useRef(null);
 const editorPrompted=useRef(false);
 const editionLogin=!!edition&&st.dedicated;
 const key=useRef({}),serial=useRef(0),lock=useRef(false),timer=useRef(),modal=useRef(null),refreshFlag=useRef(false);
 const [practice,setPractice]=useState(sample);
 const sampleRaw=useRef(null), memoryOnly=useRef(false);
 const game=st.game,g=game??(samplePage?practice:sample),demo=!game,last=g.rounds.length-1,idx=pick==null?last:Math.min(pick,last),r=g.rounds[idx],completed=idx<last||g.finished,n=idx+(completed?1:0),final=idx===3&&g.finished,standing=rows(g,n,final),type=m?.type;
 function flash(s){Z(s);clearTimeout(timer.current);timer.current=setTimeout(()=>Z(''),2600)}
 function open(type,data={}){F('');const v=type?{type,...data,...(samplePage?{base:sampleRaw.current}:{})}:null;M(v);modal.current=v}
 function close(){open(null);void sync()}
 function patch(v){M(q=>({...q,...v}))}
 function readSampleRaw(){
  if(!memoryOnly.current){
   try{return localStorage.getItem(sampleStorageKey)}catch{memoryOnly.current=true}
  }
  return sampleRaw.current;
 }
 function showSample(raw){
  sampleRaw.current=raw;
  setPractice(restoreSample(raw));
 }
 function refreshSample(){
  const raw=readSampleRaw();
  if(raw!==sampleRaw.current)showSample(raw);
 }
 async function saveSample(op,more){
  function commit(){
   const base=readSampleRaw();
   if(base!==m.base){
    showSample(base);open(null);flash('別のタブで更新されました。入力画面を開き直してください。');return;
   }
   const next=op==='sampleReset'?example():editSample(restoreSample(base),{...more,op});
   const raw=op==='sampleReset'?null:serializeSample(next);
   if(!memoryOnly.current){
    try{if(raw===null)localStorage.removeItem(sampleStorageKey);else localStorage.setItem(sampleStorageKey,raw)}
    catch{memoryOnly.current=true}
   }
   sampleRaw.current=raw;setPractice(next);
   if(op==='prize'){patch({base:raw,prizeNotice:more.action==='add'?'受賞者を登録しました。':'登録を取り消しました。'});return}
   open(null);
   P(op==='score'?more.round:null);selectTab(0);
   flash(memoryOnly.current?'この画面に反映しました（ブラウザ保存は利用できません）':op==='sampleReset'?'初期のサンプルに戻しました':op==='advance'?'回戦を確定しました':'このブラウザに点数を保存しました');
  }
  if(navigator.locks)await navigator.locks.request(sampleStorageKey,commit);else commit();
 }
 async function sync(manual=false){
  const num=++serial.current,read={...key.current};
  if(samplePage){refreshSample();R(true);E('');return}
  if(manual)RF(true);refreshFlag.current=true;
  try{let d=await api({op:'read',...read});if(serial.current!==num)return;
   if(!edition && !read.ticket && d.edition && (read.id)){
    const target=new URL('/tournaments/'+d.edition,location.origin);
    const ruleTab=ruleTabPaths[tabFromUrl()];
    if(ruleTab)target.searchParams.set('tab',ruleTab);
    if(ruleTab==='rules' && new URLSearchParams(location.search).get('rules')==='detail')target.searchParams.set('rules','detail');
    location.replace(target.href);return
   }
   S(d);IV(false);E('');if(manual)flash('最新の状態を確認しました');
  }catch(e){if(serial.current!==num)return;
   if(e.status===404){S({});IV(true);open(null)}
   E(e.status?e.message:'通信できません。接続を確認して再読み込みしてください。');
  }finally{if(serial.current===num){R(true);refreshFlag.current=false;RF(false)}}
 }
 useEffect(()=>{
  const init=()=>{const frag=(edition||samplePage)?'':location.hash;const setting=frag.startsWith('#setup=');if(setting){bootstrap.current=frag.slice(7);history.replaceState(null,'',location.pathname+location.search)}else if(frag)bootstrap.current=null;let t=frag&&!setting?frag.slice(1).replace(/^view=/,''):null;const id=new URLSearchParams(location.search).get('record');key.current=samplePage?{}:t!=null?{ticket:t}:edition?{edition}:id?{id}:managerPage?{management:true}:{};V(!samplePage&&t!=null);S({});R(false);IV(false);open(null);T(tabFromUrl());P(null);void sync()};
  init();
  if(samplePage){
   const changed=e=>{if((e.key===sampleStorageKey||e.key===null)&&!modal.current)refreshSample()};
   window.addEventListener('storage',changed);
   return()=>window.removeEventListener('storage',changed);
  }
  const poll=()=>{if(!document.hidden&&!lock.current&&!refreshFlag.current&&(!modal.current||['person','table'].includes(modal.current.type)))void sync()};
  const clock=setInterval(poll,10000);window.addEventListener('hashchange',init);document.addEventListener('visibilitychange',poll);
  return()=>{clearInterval(clock);window.removeEventListener('hashchange',init);document.removeEventListener('visibilitychange',poll)}
 },[]);
 useEffect(()=>{
  if(editorPage&&ready&&st.dedicated&&!st.readOnly&&!editorPrompted.current){
   editorPrompted.current=true;
   startEntry();
  }
 },[editorPage,ready,st.dedicated,st.admin]);
 useEffect(()=>{if(ready&&st.setup&&bootstrap.current)open('auth')},[ready,st.setup]);
 useEffect(()=>{if(!st.admin||!st.remaining)return;const x=setTimeout(()=>{open(null);S({});R(false);void sync();flash('管理時間が終了しました')},st.remaining);return()=>clearTimeout(x)},[st.remaining,st.admin]);
 function selectTab(index){
  T(index);
  const url=new URL(location.href);
  if(ruleTabPaths[index])url.searchParams.set('tab',ruleTabPaths[index]);
  else url.searchParams.delete('tab');
  history.replaceState(history.state,'',url);
 }
 function manage(){open(st.admin?'manage':'auth')}
 function tournamentForm(scheduled=st.date){
   open('new',{title:'第'+edition+'回 麻雀大会',date:scheduled??'',names:all.map(()=>''),register:true});
 }
 function startEntry(){if(!st.admin)open('auth');else if(!game)tournamentForm(st.date);else open('manage')}
 function newForm(edit){open(edit?'roster':'new',{title:edit?g.title:'麻雀大会',date:edit?g.date:today(),names:edit?[...g.names]:all.map(()=>''),uuid:crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')})}
 function scores(k,round=last){const rd=g.rounds[round];open('score',{k,round,values:group(rd,k).map(i=>rd.scores[i]?.toString()??'')})}
 async function act(op,more={}){
  if(lock.current)return;lock.current=true;B(true);F('');const seq=++serial.current;refreshFlag.current=false;RF(false);
  try{
   if(samplePage){await saveSample(op,more);return}
   const d=await api({op,id:game?.id,version:game?.version,...more});if(seq!==serial.current)return;
   if(d.game){
    if(op==='create'){location.assign('/?record='+encodeURIComponent(d.game.id));return}
    key.current=edition?{edition}:{id:d.game.id};
    S(q=>({...q,game:d.game}));
    if(op==='prize'){patch({prizeNotice:more.action==='add'?'受賞者を登録しました。':'登録を取り消しました。'});return}
    P(null);selectTab(0)
   }
   if(op==='logout'){S({admin:false,game:null,owner:false,setup:false});open(null);void sync();flash('管理を終了しました')}
   else if(['setup','login','editorLogin','password'].includes(op)){
     const v=await api({op:'read',...key.current});if(!v.admin)throw Error('認証を保持できません。標準ブラウザで開き直してください。');bootstrap.current=null;S(v);if(edition&&!v.game)tournamentForm(v.date);else open(v.readOnly||key.current.id&&op!=='password'?null:'manage');if(op==='password')flash('パスワードを変更しました')
   }else if(d.ticket)open('share',{link:location.origin+'/#view='+d.ticket});
   else if(d.items)open('list',{items:d.items});
   else {open('manage');flash(['create','registerTournament'].includes(op)?'大会を登録しました':'保存しました')}
  }catch(e){F(e.status||e.message.startsWith('認証')?e.message:'通信を確認し、画面を閉じて保存状態をご確認ください。');}
  finally{lock.current=false;B(false)}
 }
 const submit=e=>{
  e.preventDefault();const values=new FormData(e.target);
  if(type==='auth'||type==='password'){
   const password=values.get('pass'),next=type==='password'?values.get('next'):password;
   if(type==='auth'&&editionLogin){
    act('editorLogin',{edition,password});return;
   }
   if((st.setup||type==='password')&&next!==values.get('confirm'))return F('確認用パスワードが一致しません。');
   act(type==='password'?'password':st.setup?'setup':'login',{password,bootstrap:st.setup?bootstrap.current:undefined,next:type==='password'?next:undefined})
  }
  if(type==='new'||type==='roster')act(m.register?'registerTournament':type==='new'?'create':'roster',{id:type==='new'?m.uuid:g.id,edition,title:m.title,date:m.date,names:m.names});
  if(type==='score'){
   const {error}=checkScoreInputs(m.values);
   if(error)return F(error);
   act('score',{table:m.k,scores:m.values.map(Number),...(samplePage?{round:m.round}:{})})
  }
 };
 // Scanned score sheets preserve participant row numbers, not the original draw.
 const numberLabel=g.note?'原票番号':'抽選番号';
 const firstNumber=i=>g.note?i+1:g.rounds[0].order.indexOf(i)+1;
 const drawBadge=i=><small className="drawBadge">{numberLabel} <b>{firstNumber(i)}</b></small>;
 const viewPlayer=i=>open('person',{i}),through=n?rounds[n-1]+'終了時':'順位確定前';
 function pill(k){return <span className={'tag c'+k}>{ABC[k]}卓</span>}
 const info=(i)=>g.rounds.map((rd,j)=><div key={j} className="detailrow personRound"><span>{rounds[j]}</span>{pill(desk(rd,i))}<b>{fmt(rd.scores[i])}</b></div>);
 const menu=(I,label,fn)=><button className="menu" onClick={fn}><I size={18}/>{label}</button>;
 const confirm=(label)=> <button type="submit" className="primary">{busy?'処理中…':label}</button>;

 function inner(){
  if(type==='sampleTables'){
   const rd=g.rounds[m.round];
   return <><label>回戦<select value={m.round} onChange={e=>patch({round:Number(e.target.value)})}>
    {g.rounds.map((_,i)=><option key={i} value={i}>{rounds[i]}</option>)}</select></label>
    <div className="three">{ABC.map((a,k)=><button key={a} className={'c'+k} onClick={()=>scores(k,m.round)}><b>{a}卓</b><br/>{saved(rd,k)?unbalancedTables(rd).includes(a)?'合計を修正':'修正':'入力'}</button>)}</div>
    {m.round===last&&!g.finished&&<AdvanceButton round={rd} onClick={()=>open('advance',{priority:[...g.rounds[0].order]})}/>}
    {m.round<last&&<p>修正すると以降の卓組みを累計順に組み直します。入力済みの点数は各選手に引き継ぎます。</p>}
   </>;
  }
  if(type==='sampleReset')return <><p>このブラウザで入力したサンプルの点数・特別賞と進行状況を、最初の状態に戻します。</p><button className="primary" onClick={()=>act('sampleReset')}>初期のサンプルに戻す</button></>;
  if(type==='person'){const z=g.finished?finalists(g).find(p=>p.i===m.i):null;const c=g.rounds.filter(rd=>rd.scores[m.i]!=null).length;return <><h3>{g.names[m.i]}</h3>{z&&<p className="personalAward"><ResultAward title={z.title}/><span>決勝{ABC[desk(g.rounds[3],m.i)]}卓{z.place}位</span></p>}{info(m.i)}<div className="detailrow"><strong>入力済みの累計</strong><b>{c?fmt(total(g,m.i,4)):'—'}</b></div><p>素点 ÷ 100 で表示</p></>}
  if(type==='table')return <><h3>{rounds[idx]} · {ABC[m.k]}卓</h3>{group(r,m.k).map(i=><div key={i} className="detailrow deskScoreRow">
   <span>{idx===0&&drawBadge(i)}{g.names[i]}</span>
   {r.scores[i]==null?<b>—</b>:<button className="deskScoreLink" onClick={()=>viewPlayer(i)} aria-label={g.names[i]+'の個人成績（'+fmt(r.scores[i])+'）'}>{fmt(r.scores[i])}</button>}
  </div>)}<p>{saved(r,m.k)?'入力済み':'素点はまだ入力されていません。'}</p>{samplePage&&<button className="primary" onClick={()=>scores(m.k,idx)}>{saved(r,m.k)?'点数を修正':'点数を入力'}</button>}</>;
  if(type==='auth'&&!editionLogin&&st.setup&&!bootstrap.current)return <p>管理者パスワードは未設定です。主催者用の初回設定リンクを開き、パスワードを登録してください。</p>;
  if(type==='auth'||type==='password'){
   const pass=(id,label,fresh)=><label>{label}<input type="password" autoComplete={fresh?'new-password':'current-password'} minLength={fresh?12:1} maxLength={128} name={id} required/></label>;
   return <form onSubmit={submit}><p>{editionLogin?'この大会の管理者パスワードを入力してください。認証は30分間有効です。':st.setup?'管理者パスワードを12文字以上で設定してください。長く、使い回しのないものを選び、大切に保管してください。':'主催者専用の操作です。認証は30分間有効です。'}</p>{pass('pass',type==='password'?'現在のパスワード':'管理者パスワード',!editionLogin&&st.setup)}{type==='password'&&pass('next','新しいパスワード（12文字以上）',true)}{(!editionLogin&&st.setup||type==='password')&&pass('confirm','もう一度入力',true)}{confirm(!editionLogin&&st.setup?'パスワードを設定':type==='password'?'変更する':'管理を開始')}</form>
  }
  const current=g.rounds.at(-1);
  if(type==='manage')return <>{game?<><small>{g.title}</small><h3>{g.finished?'大会終了':rounds[last]+'の入力'}</h3>{!g.finished&&<><div className="three">{ABC.map((a,k)=><button className={'c'+k} key={k} onClick={()=>scores(k)}><b>{a}卓</b><br/>{saved(current,k)?'修正':'入力'}</button>)}</div><AdvanceButton round={current} onClick={()=>open('advance',{priority:[...g.rounds[0].order]})}/></>}{menu(Share2,'閲覧リンクを配る',()=>edition?open('share',{link:location.origin+'/tournaments/'+edition,published:true}):act('share'))}{menu(SquarePen,edition&&!st.master?'参加者名を編集':edition?'開催日・参加者名を編集':'大会名・開催日・参加者名を編集',()=>newForm(true))}{(last>0||g.finished)&&menu(History,'直前の確定を取り消す',()=>open('back'))}</>:<p>最初に大会と参加者12人を登録してください。</p>}{!edition&&menu(Plus,'新しい大会を作る',()=>newForm(false))}{!edition&&menu(Layers3,'大会を切り替え',()=>act('list'))}{(!edition||st.master)&&menu(KeyRound,'パスワードを変更',()=>open('password'))}{menu(LogOut,'管理を終了',()=>act('logout'))}</>;
  if(type==='new'||type==='roster')return <form onSubmit={submit}><label>大会名<input readOnly={!!m.register||!!edition} required maxLength={40} value={m.title} onChange={e=>patch({title:e.target.value})}/></label><label>開催日<input type="date" readOnly={!!st.dedicated&&(!!m.register||!st.master)} required value={m.date} onChange={e=>patch({date:e.target.value})}/></label><h3>参加者 12人</h3><p>{type==='new'?'ニックネームでも登録できます。登録時に1〜12番の抽選番号と初回の卓が決まります。':'名前は全回戦に反映されます。選手の順番は変えずに修正してください。'}</p><div className="namegrid">{all.map(i=><label key={i}>{String(i+1).padStart(2,'0')}<input required autoComplete="off" aria-label={'参加者'+(i+1)} maxLength={16} value={m.names[i]} onChange={e=>patch({names:m.names.map((x,j)=>i===j?e.target.value:x)})}/></label>)}</div>{confirm(type==='new'?'登録して初回の卓を抽選':'変更を保存')}</form>;
  if(type==='score'){
   const check=checkScoreInputs(m.values);
   const showError=!!check.error&&(check.complete||check.invalid);
   return <><h3>{rounds[m.round]} · {ABC[m.k]}卓</h3>
    <PrizeEntry game={g} round={m.round} table={m.k} onEdit={data=>act('prize',data)} notice={m.prizeNotice}/>
    <form onSubmit={submit}>
    <p>素点を入力してください（38,100点 → 表示381）。マイナス点は「±」で切り替えられます。</p>
    {group(g.rounds[m.round],m.k).map((i,j)=>{const v=m.values[j],set=s=>patch({values:m.values.map((x,k)=>j===k?s:x)});return <label key={i}>{m.round===0&&drawBadge(i)}{g.names[i]}<div className="scoreInput"><button type="button" aria-label={g.names[i]+'の正負切替'} onClick={()=>set(v.startsWith('-')?v.slice(1):'-'+v)}>±</button><input inputMode="numeric" placeholder="38100" required maxLength={11} aria-label={g.names[i]+'の素点'} value={v} onChange={e=>set(e.target.value.normalize('NFKC').replace(/−/g,'-').replace(/^(-?\d{1,3})(,\d{3})+$/,s=>s.replaceAll(',','')))}/><output>{/^-?\d+$/.test(v)?fmt(Number(v)):'—'}</output></div></label>})}
    <div role="status" aria-live="polite" className={'scoreCheck'+(showError?' mismatch':!check.error?' matched':'')}>
     <strong>卓合計 {check.total.toLocaleString('ja-JP')}点 / {tableTarget.toLocaleString('ja-JP')}点</strong>
     <span>{showError?check.error:check.error?'35,000点 × 4人（表示合計 1,400）':'合計が一致しました（表示合計 1,400）。'}</span>
    </div>
    <button type="submit" className="primary" disabled={!!check.error||busy}>{busy?'処理中…':'4人分を保存'}</button>
   </form></>;
  }
  if(type==='advance'){
   let ts=ties(g),order=ranked(g,last+1,m.priority);
   return <><p>{rounds[last]}を確定します。{last===3?'表彰順':'次の卓組み'}を確認してください。</p>{ts.length>0&&<><h3>同点の順序を確認</h3><p>上にいる方を優先します。必要に応じて順序を変更してください。</p>{ts.map((list,j)=>{const ids=m.priority.filter(i=>list.includes(i));return <div className="tie" key={j}>{ids.map((i,k)=><div key={i}><span>{g.names[i]}</span><b>{fmt(last===3?current.scores[i]:total(g,i,last+1))}</b>{k>0&&<button onClick={()=>patch({priority:m.priority.map(a=>a===i?ids[k-1]:a===ids[k-1]?i:a)})}>上へ</button>}</div>)}</div>})}</>}{last===3?finalists(g,m.priority).slice(0,6).map(({i,title})=><p key={i} className="awardPreview"><strong>{title}</strong><span>{g.names[i]}</span></p>):ABC.map((a,k)=><p key={a} className="drawPreview">{pill(k)} <span>{order.slice(k*4,k*4+4).map(i=>g.names[i]).join(' / ')}</span></p>)}<button className="primary" onClick={()=>act('advance',{priority:m.priority})}>{last===3?'最終結果を確定':rounds[last+1]+'を開始'}</button></>
  }
  if(type==='back'||type==='rotate')return <><p>{type==='rotate'?'配布済みのリンクは無効になります。新しいリンクを参加者へ配り直してください。':g.finished?'表彰を取り消し、決勝戦を修正できる状態に戻します。':'現在の'+rounds[last]+'の点数・特別賞の登録・卓組みを破棄し、'+rounds[last-1]+'を修正できる状態に戻します。破棄した入力は復元できません。'}</p><button className="primary" onClick={()=>act(type)}>{type==='rotate'?'旧リンクを無効にして再発行':g.finished?'表彰を取り消す':'破棄して戻る'}</button></>;
  if(type==='share')return <><p>{m.published?'大会一覧からも開ける公開成績ページです。':'「'+g.title+'」専用の閲覧リンクです。参加者に配ってください。'}</p><input aria-label="閲覧リンク" readOnly value={m.link} onClick={e=>e.target.select()}/><button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(m.link);patch({copied:true})}catch{F('リンク欄を長押ししてコピーしてください。')}}}><Copy size={16}/>{m.copied?'コピー済み':'リンクをコピー'}</button>{typeof navigator!=='undefined'&&navigator.share&&menu(Share2,'共有メニューを開く',()=>navigator.share({title:g.title,url:m.link}).catch(()=>{}))}{!m.published&&menu(RefreshCw,'リンクを再発行',()=>open('rotate'))}</>;
  if(type==='list')return m.items.map(x=><button className="menu" key={x.id} onClick={()=>{location.assign('/?record='+encodeURIComponent(x.id))}}>{x.date}　{x.title}</button>);
 }


 const navigation=<nav className="boardNav" aria-label="大会の表示切り替え"><div>{tabs.map((label,index)=>{
  if(edition&&!game&&index===1)return null;
  const Icon=icons[index];
  return <button key={label} aria-pressed={tab===index} className={tab===index?'active':''} onClick={()=>selectTab(index)}><Icon size={17}/>{label}</button>;
 })}</div>{!samplePage&&<button className="refresh" disabled={refreshing} aria-label="最新の状態に更新" onClick={()=>sync(true)}><RefreshCw size={14}/><span>自動更新</span></button>}</nav>;
 return <><header><div className="shell top"><div className="brand"><img src="/favicon.svg" width="41" height="41" alt=""/><b>雀ボード</b><span>MAHJONG BOARD</span></div><div className="tools"><a className="homeLink" href="/">大会一覧</a><span className="readonly"><Eye size={15}/>{samplePage?'サンプル':st.admin&&!st.readOnly?'管理モード':'閲覧モード'}</span>{ready&&!error&&!invalid&&!viewer&&!samplePage&&!st.readOnly&&<button className="adminBtn" onClick={edition?startEntry:manage} disabled={!ready}><LockKeyhole size={15}/>{edition?'管理者入力':'管理者'}</button>}</div></div></header>
 <main className="shell">{error&&<div role="alert" className="error">{error} <button onClick={()=>sync(true)}>再読み込み</button></div>}
 {invalid||(!game&&viewer)||(!game&&error)?null:!ready?<div className="loading">大会を読み込み中…</div>:!game&&edition?<>{navigation}
  {tab===2?<Rules/>:tab===3?<PlayRules/>:<Panel icon={UsersRound} en="TOURNAMENT" title={'第'+edition+'回 麻雀大会'}><article>
   <h3>開催準備中</h3>{st.date&&<p>開催日　{date(st.date)}</p>}<p>参加者12人の登録が済むと、予選1回戦の卓組みがここに表示されます。</p>
   {!st.readOnly&&<button className="primary" style={{maxWidth:320}} onClick={startEntry}>{st.admin?'参加者を登録':'管理者として参加者を登録'}</button>}
   {st.admin&&<button className="textBtn" onClick={()=>act('logout')} disabled={busy}>管理を終了</button>}
  </article></Panel>}</>:!game&&(key.current.id||managerPage)?<Panel icon={LockKeyhole} en="PRIVATE RECORD" title="主催者専用の大会記録"><article>{st.owner?<><p>大会管理から記録を選べます。</p><button className="primary" onClick={manage}>大会管理</button></>:<><p>管理者パスワードを入力すると、この大会の成績を確認・編集できます。参加者の方は、主催者から届いた閲覧リンクをお使いください。</p><button className="primary" style={{maxWidth:320}} onClick={manage}>管理者パスワードで開く</button></>}</article></Panel>:<>
 <div className="hero"><div className="heroBody"><small><i/> TOURNAMENT DASHBOARD</small><div className="heroTitle"><h1>{g.title}</h1>{demo?<span className="sample">サンプル</span>:g.note?<span className="sample">{g.previewUntil?"紹介用":"原票から再現"}</span>:null}</div><div className="meta">{!demo&&<span><CalendarDays/>{date(g.date)}</span>}<span><UsersRound/>12人</span><span><Layers3/>3卓</span></div></div><img className="tiles" src="/tiles.svg" alt="三索・中・五筒の麻雀牌"/></div>
 <section className="progress" aria-label="大会進行"><div className="progressTitle"><span className="light"/>{g.finished?'大会終了':'大会進行中'}</div><div className="steps">{rounds.map((a,k)=><button key={a} disabled={k>last} aria-pressed={k===idx} onClick={()=>{P(k===last?null:k);selectTab(0)}} className={(k<last||g.finished?'done ':k===last?'now ':'future ')+(idx===k?'chosen':'')}><u>{k<last||g.finished?<Check size={14} strokeWidth={3}/>:k===3?<Trophy size={14}/>:k+1}</u>{a}</button>)}</div></section>
 {samplePage&&<section className="sampleEntry" aria-label="サンプルの点数入力">
  <button className="primary" onClick={()=>open('sampleTables',{round:idx})}><SquarePen size={18}/>点数を入力・修正</button>
  <span>変更はこのブラウザに保存されます。</span>
  {sampleRaw.current!==null&&<button className="sampleUndo" onClick={()=>open('sampleReset')}>初期状態に戻す</button>}
 </section>}
 {navigation}
 {tab===0&&<SpecialPrizes game={g}/>}
 {tab===0?<div className="board">
 <Panel className={final?'finalStandings':undefined} icon={Trophy} en={final?'FINAL RESULTS':'STANDINGS'} title={final?'最終結果':n?'累計ランキング':'予選1回戦の抽選順'} aside={<span className="bubble">{final?'表彰確定':through}</span>}>
 <div className="scroll"><table className="ranks"><thead><tr><th>{final?'表彰':n?'順位':numberLabel}</th><th>参加者</th>{final?<><th>決勝卓</th><th>決勝</th></>:rounds.slice(0,Math.max(1,n)).map((a,j)=><th key={a}>{j+1}回戦</th>)}<th>累計</th></tr></thead>
 <tbody>{standing.map(({i,place,title},j)=><tr key={i} className={final?awardTone(title):undefined}><td>{final?<ResultAward title={title}/>:<span className={'medal '+(n?'m'+j:'')}>{n?j+1:firstNumber(i)}</span>}</td><td><button onClick={()=>viewPlayer(i)}>{g.names[i]}</button></td>{final?<><td>{ABC[desk(r,i)]}卓{place}位</td><td>{fmt(r.scores[i])}</td></>:g.rounds.slice(0,Math.max(1,n)).map((rd,a)=><td key={a}>{fmt(rd.scores[i])}</td>)}<td className="sum">{n?fmt(total(g,i,n)):'—'}</td></tr>)}</tbody></table></div><div className="footnote"><Info size={14}/>スコアは素点を100で割った値です。</div></Panel>
 <div className="side"><Panel icon={Grid2X2} en="TABLE ASSIGNMENTS" title="卓組み" aside={<span className="bubble green">{rounds[idx]}</span>}><div className="desks">{ABC.map((a,k)=><button key={a} className={'desk c'+k} onClick={()=>open('table',{k})}><div className="deskTop"><strong><span>{a}</span>卓</strong><span>{idx===0?numberLabel:'累計 '+(k*4+1)+'〜'+(k*4+4)+'位'}</span></div><div className="players">{group(r,k).map((i,j)=><div key={i}><em>{idx?k*4+j+1:firstNumber(i)}</em><b>{g.names[i]}</b></div>)}</div></button>)}</div><div className="footnote"><Info size={14}/>{idx?'直前の予選累計順で卓を編成':g.note?'名前の左は原票の参加者番号です。':'名前の左は予選1回戦の抽選番号です。'}</div></Panel>
 <div className="status"><span className="ibox"><TableProperties size={19}/></span><div><h3>{rounds[idx]}の入力状況</h3><p>{completed?'確定済み':count(r)===3?'確定待ち':'卓ごとに成績を反映'}</p></div><b>{count(r)} <small>/ 3 卓</small></b></div></div></div>:tab===1?<Panel icon={TableProperties} en="SCORE SHEET" title="成績一覧" aside={<span className="bubble">12人</span>}><div className="scroll"><table className="sheet"><colgroup><col className="sheetPlayerCol"/>{rounds.map(t=><col key={t} className="sheetRoundCol"/>)}<col className="sheetTotalCol"/></colgroup><thead><tr><th>参加者</th>{rounds.map(t=><th key={t}>{t}</th>)}<th>入力済み累計</th></tr></thead><tbody>{all.map(i=><tr key={i}><td><button onClick={()=>viewPlayer(i)}>{g.names[i]}</button></td>{rounds.map((t,j)=>{const rd=g.rounds[j];return <td key={j}><div className="roundScore">{rd&&pill(desk(rd,i))}<span className="roundValue">{fmt(rd?.scores[i])}</span></div></td>})}<td className="sum">{g.rounds.some(x=>x.scores[i]!=null)?fmt(total(g,i,4)):'—'}</td></tr>)}</tbody></table></div><div className="footnote">確定前の入力も含みます。名前を押すと個人成績が開きます。</div></Panel>:tab===2?<Rules/>:<PlayRules/>}
 {tab<2&&g.note&&<section className="panel sheetNote"><h3>原票の照合メモ</h3><p style={{marginTop:6}}>{g.note}</p></section>}
 <footer><b>雀ボード</b><span>{demo?'実装画面 · 参加者と成績は架空です':g.previewUntil?'紹介用の記録 · 閲覧期限 '+new Date(g.previewUntil).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+'（日本時間）':'成績更新 '+new Date(g.updated).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})}</span></footer></>}
 </main>{m&&<Modal key={type} title={m.register?'第'+edition+'回大会の参加者登録':titles[type]} busy={busy} close={close}><fieldset disabled={busy}>{inner()}{err&&<div role="alert" className="error">{err}</div>}{st.admin&&!['person','table','manage','auth'].includes(type)&&<button className="textBtn" onClick={()=>open('manage')}>大会管理に戻る</button>}</fieldset></Modal>}{toast&&<div className="toast" role="status">{toast}</div>}</>
}
