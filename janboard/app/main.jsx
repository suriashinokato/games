import {createRoot} from 'react-dom/client';
import Board from './board';
import Directory, {RulesPage, NotFound} from './directory';
import './globals.css';

const root = createRoot(document.getElementById('root'));
function render() {
  const url = new URL(location.href);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const tournament = /^\/tournaments\/([1-9]\d*)(\/manage)?$/.exec(path);
  let title, page;
  if (path === '/' && (url.hash || url.searchParams.has('record'))) {
    title = '大会ボード';
    page = <Board key="legacy" managerPage={!url.hash || url.hash.startsWith('#setup=')}/>;
  } else if (path === '/rules' || (path === '/' && url.searchParams.get('tab') === 'rules')) {
    title = '対局ルール'; page = <RulesPage/>;
  } else if (path === '/') {
    title = '大会一覧'; page = <Directory/>;
  } else if (tournament) {
    const editorPage = !!tournament[2] || url.searchParams.get('input') === '1';
    title = '第' + tournament[1] + '回大会' + (editorPage ? ' 管理者入力' : '');
    page = <Board key={path} edition={Number(tournament[1])} editorPage={editorPage}/>;
  } else if (path === '/demo') {
    title = '実装画面（サンプル）'; page = <Board key="demo" samplePage/>;
  } else if (path === '/manage') {
    title = '大会管理'; page = <Board key="manager" managerPage/>;
  } else {
    title = 'ページが見つかりません'; page = <NotFound/>;
  }
  document.title = title + ' | 雀ボード';
  root.render(page);
}
render();
window.addEventListener('hashchange', render);
