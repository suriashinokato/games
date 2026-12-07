import {Crown, Gem, Medal, Trophy} from 'lucide-react';
import {labels} from '../lib/game.mjs';
import './result-award.css';

const tones = ['gold', 'silver', 'bronze', 'jade', 'jade', 'jade'];
const symbols = [Crown, Trophy, Medal, Gem, Gem, Gem];

export function awardTone(title) {
  return tones[labels.indexOf(title)];
}

export function ResultAward({title}) {
  const rank = labels.indexOf(title);
  if (rank < 0) return <span className="unplaced">{title}</span>;
  const Symbol = symbols[rank];
  return <strong className={'resultAward ' + tones[rank]}>
    <span className="awardSeal" aria-hidden="true"><Symbol size={17} strokeWidth={1.8}/></span>
    <span className="awardTitle">{title}</span>
  </strong>;
}
