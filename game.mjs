import {setupLesson} from './lesson.mjs';
import {Table, streets, bestHand} from './engine.mjs';
const get = id => document.getElementById(id);
const labels = {A: 'Ace', K: 'King', Q: 'Queen', J: 'Jack', 0: '10'};
const suitNames = {C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades'};
const tips = [
  'You have two private cards. Acting later gives you more information about how others value their hands.',
  'The flop reveals three shared cards. Compare your made hand with possible straights or flushes on the board.',
  'The turn adds a fourth shared card and doubles the betting limit. One card remains to improve your hand.',
  'The river completes the board. Use the best five cards available, even if they all come from the board.'
];
let table = new Table();
let timer;
function card(code) {
  if (!code) return '<span class="card empty" aria-hidden="true"></span>';
  const alt = code === 'back' ? 'Face-down card' : `${labels[code[0]] || code[0]} of ${suitNames[code[1]]}`;
  return `<img class="card" src="./cards/${code}.svg" alt="${alt}">`;
}
function renderSeat(player, index) {
  const visible = index === 0 || (table.phase === 'result' && table.showdown && !player.folded);
  const cards = player.cards.length ? player.cards.map(code => card(visible ? code : 'back')).join('') : card() + card();
  const button = table.number && table.button === index ? '<span class="marker" aria-label="Dealer button">D</span>' : '';
  const status = table.phase === 'result' && visible && !player.folded && table.showdown && player.cards.length ? player.hand.name : player.status;
  const net = table.phase === 'result' ? `<span class="net" data-loss="${player.net < 0}">${player.net > 0 ? '+' : ''}${player.net} net</span>` : '';
  const winner = Boolean(table.phase === 'result' && table.awards.has(player));
  return `<article class="seat" data-turn="${table.actor === index}" data-folded="${Boolean(player.folded)}" data-winner="${winner}" aria-label="${player.name}">
    <div class="pocket">${cards}</div>
    <div class="seat-info"><strong>${player.name}</strong>${button}<span class="balance">${player.chips} chips</span></div>
    <div class="seat-status">${status}${net}</div>
  </article>`;
}
function setText(id, value) {
  const element = get(id);
  if (element.textContent !== value) element.textContent = value;
}
function setActions(actions) {
  const container = get('buttons');
  const next = actions.map(([key, label]) => `<button class="${key === 'fold' ? '' : key === 'raise' ? 'secondary' : 'primary'}" data-action="${key}">${label}</button>`).join('');
  if (container.innerHTML === next) return;
  const focused = container.contains(document.activeElement);
  container.innerHTML = next;
  if (focused || document.activeElement === get('status')) (container.querySelector('.primary') || get('status')).focus();
}
function render() {
  const playing = table.phase === 'playing';
  const result = table.phase === 'result';
  const player = table.players[0];
  const hand = player.cards.length && !player.folded ? bestHand([...player.cards, ...table.board]) : null;
  get('opponents').innerHTML = table.players.slice(1).map((other, index) => renderSeat(other, index + 1)).join('');
  get('human').innerHTML = renderSeat(player, 0);
  get('board').innerHTML = Array.from({length: 5}, (_, index) => card(table.board[index])).join('');
  get('streets').innerHTML = streets.map((street, index) => `<li ${table.number && table.street === index ? 'aria-current="step"' : ''}>${street}</li>`).join('');
  setText('pot', `${result ? 'Final pot' : 'Pot'} · ${result ? [...table.awards.values()].reduce((sum, amount) => sum + amount, 0) : table.pot} chips`);
  setText('hand-number', table.number ? `HAND ${table.number} · ${result ? 'COMPLETE' : streets[table.street].toUpperCase()}` : 'TABLE READY');
  get('history').replaceChildren(...(table.log.length ? [...table.log].reverse() : ['Actions appear here after the first deal.']).map(entry => {
    const item = document.createElement('li');
    item.textContent = entry;
    return item;
  }));
  get('reset').disabled = playing;
  get('lesson-replay').disabled = playing;
  get('made-hand').hidden = !hand;
  if (hand) {
    setText('made-hand-name', `Your best five · ${hand.name}`);
    get('best-cards').innerHTML = hand.cards.map(card).join('');
  }
  if (result || !playing) {
    setText('status', result ? table.result : 'Deal a hand to begin.');
    setText('coach-title', result ? table.showdown ? 'Showdown' : 'The hand ends on a fold' : 'Your first hand');
    setText('coach', result ? `${table.showdown ? 'Compare the revealed hands. The best five cards decide each pot.' : 'The last player in the hand wins the matched chips without showing their cards.'} ${table.canDeal ? 'Your net change is shown next to your seat.' : 'Reset the stacks to play again.'}` : 'Start with 400 chips. Two players post blinds. The dealer gives each player two cards and prompts you when it’s your turn.');
    setActions(table.canDeal ? [['deal', result ? 'Deal next hand' : 'Deal first hand']] : [['reset', 'Reset stacks']]);
    return;
  }
  const options = table.options();
  setText('coach-title', streets[table.street]);
  setText('coach', tips[table.street]);
  if (table.actor !== 0) {
    setText('status', `${table.players[table.actor].name} to act`);
    setActions([]);
    return;
  }
  setText('status', options.call ? `Your turn · ${options.call} chips to call` : 'Your turn · You can check');
  const actions = [['fold', 'Fold'], ['call', options.call ? `Call ${options.call}${options.call === player.chips ? ' · all-in' : ''}` : 'Check']];
  if (options.raise) actions.push(['raise', options.price ? `Raise to ${options.price + table.step}` : `Bet ${table.step}`]);
  setActions(actions);
}
function update() {
  clearTimeout(timer);
  render();
  if (table.phase === 'playing' && table.actor > 0) {
    timer = setTimeout(() => {
      table.computer();
      update();
    }, 425);
  }
}
function reset() {
  if (table.phase === 'playing') return;
  if (table.number && table.canDeal && !window.confirm('Reset all four stacks to 400 chips?')) return;
  table = new Table();
  update();
}
get('buttons').addEventListener('click', event => {
  const action = event.target.closest('button')?.dataset.action;
  if (action === 'reset') return reset();
  if (action === 'deal') table.deal();
  else if (table.actor === 0) table.act(action);
  update();
});
get('rules-open').addEventListener('click', () => get('rules').showModal());
get('reset').addEventListener('click', reset);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline setup failed', error));
}
update();
setupLesson();
