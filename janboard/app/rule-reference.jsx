import {useId, useState} from 'react';

const menzen = '門前のみ';
const same = '鳴いても同じ';
const yakus = [
  ['1翻役', [
    ['立直（リーチ）', menzen, 'テンパイを宣言し、1,000点を供託してアガる。'],
    ['一発（イッパツ）', menzen, 'リーチ成立から次の自分のツモまでにアガる。その間にチー・ポン・カンが成立すると消える。'],
    ['門前清自摸和（メンゼンツモ）', menzen, '鳴かずに自分でアガリ牌を引く。暗槓があってもよい。'],
    ['平和（ピンフ）', menzen, '4組とも順子、雀頭は役牌以外、最後は両面待ち。この3条件をすべて満たす。'],
    ['断么九（タンヤオ）', same, '数牌の2〜8だけで作る。食いタンも認める。'],
    ['一盃口（イーペーコー）', menzen, '同じ色・同じ数字の順子を2組作る。'],
    ['役牌（ヤクハイ）', same, '白・發・中、自分の風、場の風の刻子または槓子が1組につき1翻。'],
    ['海底摸月（ハイテイ）', same, 'その局の牌山で最後に引ける牌でツモアガリする。嶺上牌は対象外。'],
    ['河底撈魚（ホウテイ）', same, 'その局の最後の捨て牌でロンする。'],
    ['嶺上開花（リンシャンカイホウ）', same, 'カン成立後に補充した嶺上牌でツモアガリする。'],
    ['搶槓（チャンカン）', same, '他家がポンに加えようとした牌でロンする。カンは不成立。一発の権利があれば複合する。']
  ]],
  ['2翻役', [
    ['ダブル立直（ダブルリーチ）', menzen, '誰もチー・ポン・カンをしていない自分の第一打でリーチする。通常のリーチを重ねて数えない。'],
    ['オープンリーチ（2翻）', menzen, '本大会の役。ほかにリーチ者がいないときに手牌をすべて公開して宣言する。未リーチの人が放銃した場合も2翻。'],
    ['連風牌（レンフォンパイ）', same, '場風と自風が同じ風の刻子・槓子。場風1翻と自風1翻の計2翻。'],
    ['対々和（トイトイ）', same, '4面子をすべて刻子または槓子にする。'],
    ['三暗刻（サンアンコー）', same, '自分でそろえた刻子・槓子が3組。ロン牌で完成した刻子はこの3組に含めない。'],
    ['三色同刻（サンショクドウコウ）', same, '萬子・筒子・索子で、同じ数字の刻子または槓子を1組ずつ作る。'],
    ['三槓子（サンカンツ）', same, '自分で3回カンを成立させてアガる。暗槓・明槓を問わない。'],
    ['小三元（ショウサンゲン）', same, '白・發・中のうち2種を刻子または槓子にし、残る1種を雀頭にする。役牌2組の翻も加える。'],
    ['混老頭（ホンロウトウ）', same, '1・9の数牌と字牌だけで作る。対々和または七対子と複合する。'],
    ['三色同順（サンショクドウジュン）', '鳴くと1翻', '萬子・筒子・索子で、同じ数字の並びの順子を1組ずつ作る。'],
    ['一気通貫（イッキツウカン）', '鳴くと1翻', '同じ色で123・456・789の3順子を作る。'],
    ['混全帯么九（チャンタ）', '鳴くと1翻', 'すべての面子と雀頭に1・9・字牌のいずれかを含め、順子と字牌を両方使う。'],
    ['七対子（チートイツ）', menzen, '異なる7種類の対子をそろえる。同じ牌4枚を2対子にはできない。常に25符。']
  ]],
  ['3翻役', [
    ['二盃口（リャンペーコー）', menzen, '4順子を、同じ順子2組ずつの組み合わせにする。一盃口や七対子を重ねて数えない。'],
    ['混一色（ホンイツ）', '鳴くと2翻', '萬子・筒子・索子のうち1色と字牌だけを使う。'],
    ['純全帯么九（ジュンチャン）', '鳴くと2翻', 'すべての面子と雀頭に数牌の1か9を含め、少なくとも1組は順子にする。']
  ]],
  ['6翻役', [
    ['清一色（チンイツ）', '鳴くと5翻', '字牌を使わず、萬子・筒子・索子のいずれか1色だけで作る。']
  ]],
  ['役満', [
    ['天和（テンホー）', menzen, '親が最初の14枚で、暗槓をする前にアガる。'],
    ['地和（チーホー）', menzen, '子が自分の最初のツモでアガる。それまでに誰もチー・ポン・カンをしていないこと。'],
    ['国士無双（コクシムソウ）', menzen, '3色の1・9と7種類の字牌を1枚ずつそろえ、その13種類のどれかをもう1枚そろえる。'],
    ['四暗刻（スーアンコー）', menzen, '自分で4組の刻子・槓子をそろえる。シャンポン待ちはツモで成立し、雀頭を作る単騎待ちはロンでも成立する。'],
    ['大三元（ダイサンゲン）', same, '白・發・中をすべて刻子または槓子にする。'],
    ['緑一色（リューイーソー）', same, '索子の2・3・4・6・8と發だけを使う。發がなくても成立する。'],
    ['字一色（ツーイーソー）', same, '風牌と三元牌だけで作る。字牌7種の七対子でも成立する。'],
    ['小四喜（ショウスーシー）', same, '風牌3種を刻子または槓子にし、残りの風牌を雀頭にする。'],
    ['大四喜（ダイスーシー）', same, '東・南・西・北をすべて刻子または槓子にする。'],
    ['清老頭（チンロウトウ）', same, '数牌の1と9だけで作る。'],
    ['四槓子（スーカンツ）', same, '自分で4回カンを成立させ、雀頭をそろえてアガる。'],
    ['九蓮宝燈（チューレンポウトウ）', menzen, '同じ色の1112345678999と、その色の任意の1枚で作る。カンはできない。']
  ]]
];

export function YakuList() {
  return <div className="yakuGroups">{yakus.map(([group, rows], i) =>
    <details key={group} open={i === 0}>
      <summary>{group}<span>{rows.length}種</span></summary>
      <dl>{rows.map(([name, limit, text]) => <div key={name}>
        <dt>{name}<small>{limit}</small></dt><dd>{text}</dd>
      </div>)}</dl>
    </details>
  )}</div>;
}

export function FuTable() {
  return <table className="ruleTable fuTable"><caption>面子1組に付く符</caption>
    <thead><tr><th scope="col">面子</th><th scope="col">数牌の2〜8</th><th scope="col">1・9・字牌</th></tr></thead>
    <tbody>{[['順子',0,0],['明刻',2,4],['暗刻',4,8],['明槓',8,16],['暗槓',16,32]].map(([name, simple, terminal]) =>
      <tr key={name}><th scope="row">{name}</th><td>{simple}符</td><td>{terminal}符</td></tr>
    )}</tbody></table>;
}

const fuValues = [20,25,30,40,50,60,70,80,90,100,110];
const hanValues = [1,2,3,4];
const limits = [['満貫','5翻・切り上げ等',2000],['跳満','6〜7翻',3000],['倍満','8〜10翻',4000],['三倍満','11翻以上',6000],['役満','役満1種',8000]];
const hundred = value => (Math.ceil(value / 100) * 100).toLocaleString('ja-JP');

function Payment({base, dealer, tsumo}) {
  if (!tsumo) return hundred(base * (dealer ? 6 : 4));
  if (dealer) return hundred(base * 2);
  return <><span>{hundred(base)}</span><span className="dealerPayment">{hundred(base * 2)}</span></>;
}

function Choice({legend, value, onChange, labels}) {
  const name = useId();
  return <fieldset><legend>{legend}</legend><div>{labels.map(([label, option]) =>
    <label key={label}><input name={name} type="radio" checked={value === option} onChange={() => onChange(option)}/>{label}</label>
  )}</div></fieldset>;
}

export function PointsTable() {
  const [dealer,setDealer] = useState(false);
  const [tsumo,setTsumo] = useState(false);
  const title = (dealer ? '親' : '子') + 'の' + (tsumo ? 'ツモ' : 'ロン');
  const note = !tsumo ? '放銃者が払う点数' : dealer ? '他の3人がそれぞれ払う点数' : '各欄の上段は子1人分、下段は親1人分';
  const payment = base => <Payment base={base} dealer={dealer} tsumo={tsumo}/>;
  function regular(fu, han) {
    if ((fu === 20 && (!tsumo || han < 2)) || (fu === 25 && han < (tsumo ? 3 : 2)) || (fu === 110 && han === 1)) return '—';
    const base = fu * 2 ** (han + 2);
    return payment(base >= 1920 ? 2000 : base);
  }
  return <div className="pointsRef"><div className="pointChoices">
    <Choice legend="アガった人" labels={[[ '子',false ],[ '親',true ]]} value={dealer} onChange={setDealer}/>
    <Choice legend="アガリ方" labels={[[ 'ロン',false ],[ 'ツモ',true ]]} value={tsumo} onChange={setTsumo}/>
  </div><p className="paymentHint" aria-live="polite">{title} ｜ {note}（本場・供託を除く）。</p>
  <table className="ruleTable payments"><caption>{title}の点数早見表（点）</caption>
    <thead><tr><th scope="col">符</th>{hanValues.map(h => <th scope="col" key={h}>{h}翻</th>)}</tr></thead>
    <tbody>{fuValues.map(fu => <tr key={fu}><th scope="row">{fu}符</th>{hanValues.map(h => <td key={h}>{regular(fu,h)}</td>)}</tr>)}</tbody></table>
  <p className="tableNote">「—」は該当する点数が公式早見表に掲載されていない組み合わせです。</p>
  <table className="ruleTable limitTable"><caption>{title}の満貫以上（点）</caption>
    <thead><tr><th scope="col">区分</th><th scope="col">条件</th><th scope="col">支払い</th></tr></thead>
    <tbody>{limits.map(([label, condition, base]) => <tr key={label}><th scope="row">{label}</th><td>{condition}</td><td>{payment(base)}</td></tr>)}</tbody>
  </table></div>;
}
