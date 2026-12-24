import { D, h, loadCore } from './lib.js';
import { hideTip } from './charts.js';

// path, short name, full name, what it answers
const SECTIONS = [
  ['', 'Table', 'Overview', 'The table and the records'],
  ['race', 'Race', 'Season race', 'Rank and points by week'],
  ['gw', 'Weeks', 'Gameweeks', 'Every score and line-up'],
  ['managers', 'Teams', 'Managers', 'A page for each team'],
  ['live', 'So far', 'So far this week', 'Before it is all over'],
  ['report', 'Report', 'Weekly report', 'The back page'],
  ['odds', 'Title odds', 'Title odds', 'Prizes and the forfeit'],
  ['months', 'Months', 'Manager of the month', 'A winner for each month'],
  ['h2h', 'Head to head', 'Head to head', 'Who beats whom'],
  ['transfers', 'Transfers', 'Transfers', 'Best and worst moves'],
  ['value', 'Value', 'Value', 'Money well and badly spent'],
  ['captains', 'Captains and chips', 'Captains and chips', 'Armbands and one-offs'],
  ['missed', 'What might have been', 'What might have been', 'Points left behind'],
  ['luck', 'Luck', 'Luck and what ifs', 'Fortune, and meddling'],
  ['ownership', 'Ownership', 'Ownership', 'Who owns whom'],
  ['awards', 'Awards', 'Awards', 'The trophy cabinet'],
  ['history', 'All-time', 'All-time records', 'Titles and wooden spoons'],
];
const VIEW = { '': 'overview', gw: 'gameweek', manager: 'managers', player: 'player' };
const HOME = { manager: 'managers', player: 'ownership' };

const main = document.getElementById('main'), tabs = document.getElementById('tabs'), more = document.getElementById('more'), index = document.getElementById('index');
const link = ([p, short, full, about], big) => h('a', { href: `#/${p}`, 'data-p': p }, big ? [h('b', {}, full), h('span', {}, about)] : short);
const moreBtn = h('button', { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'more', on: { click: () => toggle(more.hidden) } }, 'More');
function toggle(open) { more.hidden = !open; moreBtn.setAttribute('aria-expanded', String(open)); if (open) more.querySelector('a').focus(); }

tabs.append(...SECTIONS.slice(0, 4).map(x => link(x)), moreBtn);
more.append(...SECTIONS.slice(4).map(x => link(x, true)));
index.append(...SECTIONS.map(x => link(x)));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !more.hidden) { toggle(false); moreBtn.focus(); } });
document.addEventListener('pointerdown', e => { if (!more.hidden && !more.contains(e.target) && !moreBtn.contains(e.target)) toggle(false); });

const themeBtn = document.getElementById('theme');
const isDark = () => (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark';
const paintTheme = () => { themeBtn.textContent = isDark() ? 'Day edition' : 'Late edition'; themeBtn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode'); };
themeBtn.addEventListener('click', () => { const t = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t); } catch { /* private browsing */ } paintTheme(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paintTheme);
paintTheme();

let turn = 0, first = true;
async function route() {
  const mine = ++turn;
  hideTip(); toggle(false);
  const [path, q] = location.hash.replace(/^#\/?/, '').split('?');
  const [name = '', ...args] = path.split('/').map(decodeURIComponent);
  const here = HOME[name] || name, known = SECTIONS.some(x => x[0] === name) || HOME[name];
  document.body.classList.toggle('home', name === '');
  for (const a of document.querySelectorAll('[data-p]')) a.dataset.p === here ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  moreBtn.toggleAttribute('aria-current', SECTIONS.slice(4).some(x => x[0] === here));
  try {
    if (!known) throw new Error('There is no page at this address.');
    const view = await import(`./views/${VIEW[name] || name}.js`);
    const page = await view.default({ args, q: new URLSearchParams(q), name });
    if (mine !== turn) return;
    main.replaceChildren(...[page].flat(9).filter(Boolean));
  } catch (e) {
    if (mine !== turn) return;
    main.replaceChildren(h('div', { class: 'error' }, h('h1', { tabindex: '-1' }, 'Match abandoned'), h('p', { class: 'stand' }, e.message), h('p', {}, h('a', { class: 'go', href: '#/' }, 'Back to the table'))));
  }
  main.dataset.at = location.hash.split('?')[0];
  const t = main.querySelector('h1');
  document.title = `${name === '' ? '' : `${t?.textContent || 'Page'} | `}The Banter League`;
  if (!first) { scrollTo(0, 0); t?.focus({ preventScroll: true }); }
  first = false;
}

try {
  await loadCore();
  const next = D.next && new Date(D.next.deadline);
  document.getElementById('edition').textContent = `After gameweek ${D.last}, ${D.season}`;
  document.getElementById('foot').textContent = `Scores are after transfer hits. Data from the public FPL API, up to gameweek ${D.last}.`
    + (next ? ` Gameweek ${D.next.gw} deadline: ${next.toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}.` : '')
    + ' Not connected to the Premier League or FPL.';
  addEventListener('hashchange', route);
  await route();
} catch (e) {
  main.replaceChildren(h('div', { class: 'error' }, h('h1', {}, 'Match abandoned'), h('p', { class: 'stand' }, `The results did not load. ${e.message}. Reload to try again.`)));
}
