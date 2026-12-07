import {useEffect, useState} from 'react';
import {ArrowLeft, ArrowRight, BookOpen, CalendarDays, ChevronRight, LockKeyhole, LayoutDashboard} from 'lucide-react';
import {api} from './board';
import PlayRules from './play-rules';
import './directory.css';

export function SiteHeader({home = false}) {
  return <header><div className="shell top">
    <a className="brand brandLink" href="/"><img src="/favicon.svg" width="41" height="41" alt=""/><b>雀ボード</b><span>MAHJONG BOARD</span></a>
    {home ? <a className="homeLink" href="/rules"><BookOpen size={16}/>対局ルール</a> : <a className="homeLink" href="/"><ArrowLeft size={16}/>大会一覧</a>}
  </div></header>;
}

const dateFormat = new Intl.DateTimeFormat('ja-JP', {year:'numeric', month:'long', day:'numeric', weekday:'short', timeZone:'Asia/Tokyo'});

function TournamentLink({event}) {
  const {number, status, readOnly, date} = event;
  const active = !readOnly;
  const label = status === 'pending' ? '開催準備中' : status === 'finished' ? '大会終了' : '開催中';
  const path = '/tournaments/' + number;
  return <article className={'eventCard' + (active ? ' currentEvent' : '')}>
    <span className="eventStatus">{label}</span>
    <h2>第{number}回 麻雀大会</h2>
    <span className="eventDate"><CalendarDays size={16}/>{date ? dateFormat.format(new Date(date)) : '開催日未定'}</span>
    <div className="eventLinks"><a className="eventAction" href={path}>{active ? '大会ページを開く' : '成績を見る（閲覧のみ）'}<ArrowRight size={18}/></a>
      {active && <a className="eventEntry" href={path+'?input=1'} aria-label={'第'+number+'回の管理者入力'}><LockKeyhole size={15}/>管理者入力</a>}
    </div>
  </article>;
}

export default function Directory() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    api({op:'directory'}).then(result => {
      if (active) setEvents(result.tournaments);
    }).catch(() => {
      if (active) setError('大会一覧を取得できませんでした。');
    });
    return () => {active = false};
  }, [attempt]);
  return <><SiteHeader home/><main className="shell directory">
    <h1>大会一覧</h1>
    <section className="eventGrid" aria-label="公開大会">
      {error ? <p className="directoryError" role="alert">{error} <button className="homeLink" onClick={() => retry(attempt + 1)}>再読み込み</button></p> :
        events ? events.map(event => <TournamentLink key={event.number} event={event}/>) : <p role="status">大会を読み込み中…</p>}
    </section>
    <a className="sampleLink" href="/demo"><span className="ibox"><LayoutDashboard size={20}/></span><span><strong>実装画面（サンプル）</strong><small>架空の点数で入力・修正を試せます。</small></span><ChevronRight size={19}/></a>
  </main></>;
}

export function RulesPage() {
  return <><SiteHeader/><main className="shell"><PlayRules/></main></>;
}

export function NotFound() {
  return <><SiteHeader/><main className="shell directory"><h1>ページが見つかりません</h1><a className="homeLink" href="/">大会一覧に戻る</a></main></>;
}
