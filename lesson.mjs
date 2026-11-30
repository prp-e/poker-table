const completionKey = 'poker-table-lesson-complete';
const steps = [
  {
    title: 'Build the best five-card hand',
    text: 'You get two private hole cards. The dealer places up to five community cards face up for everyone. Use any five cards from the seven available, including both, one, or neither of your hole cards.',
    terms: [
      ['Preflop', 'Betting starts after each player gets two hole cards.'],
      ['Flop', 'The dealer reveals three community cards.'],
      ['Turn', 'The dealer reveals the fourth community card.'],
      ['River', 'The dealer reveals the fifth and final community card.']
    ]
  },
  {
    title: 'Follow the chips and the button',
    text: 'Everyone starts with 400 play-money chips. The D button moves clockwise after each hand and helps determine who acts first.',
    terms: [
      ['Stack', 'The chips a player has available.'],
      ['Blinds', 'Forced bets that start the pot. The small blind posts 10 chips and the big blind posts 20.'],
      ['Pot', 'The chips players put in during the hand. The winner receives the matched chips.'],
      ['Fixed limit', 'Bets and raises increase by 20 chips preflop and on the flop, then by 40 on the turn and river.']
    ]
  },
  {
    title: 'Choose your move',
    text: 'Your options depend on whether someone has bet. If your stack is too small to match the bet, you can call with the chips you have left. That’s an all-in call.',
    terms: [
      ['Check', 'Pass without betting when you owe zero chips.'],
      ['Bet', 'Put in the first wager of a betting round.'],
      ['Call', 'Put in enough chips to match the current bet.'],
      ['Raise', 'Increase the current bet.'],
      ['Fold', 'Give up your hand and any claim to the pot.']
    ],
    question: 'An opponent bets 20 on the flop. You owe 20 and want to stay in without increasing the bet. What do you do?',
    choices: ['Check', 'Call 20', 'Raise to 40', 'Fold'],
    correct: 1,
    feedback: ['Checking is available when you owe zero chips. Try again.', 'Correct. Calling 20 matches the bet and keeps you in the hand.', 'Raising increases the bet. Try again.', 'Folding gives up your hand. Try again.']
  },
  {
    title: 'Read the showdown',
    text: 'If everyone else folds, the remaining player wins. If two or more players remain after the river, they reveal their cards. The best hand wins, and equally strong hands split the pot. Open Rules &amp; rankings for the full hand order.',
    cards: [['AH', 'AD'], ['AC', 'KS', 'KH', '2D', '7S']],
    question: 'You have two aces. The board shows another ace, two kings, a two, and a seven. What is your best hand?',
    choices: ['Two pair', 'Three of a kind', 'Full house'],
    correct: 2,
    feedback: ['You can use all three aces and both kings. Try again.', 'The pair of kings also fits into your best five. Try again.', 'Correct. Three aces and two kings make a full house.']
  }
];
const cardNames = {A: 'Ace', K: 'King'};
const suits = {C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades'};
function example(cards, label) {
  const images = cards.map(code => `<img class="card" src="./cards/${code}.svg" alt="${cardNames[code[0]] || code[0]} of ${suits[code[1]]}">`).join('');
  return `<p>${label}</p><div class="pocket">${images}</div>`;
}
export function setupLesson() {
  const get = id => document.getElementById(id);
  const lesson = get('lesson');
  const layout = get('game-layout');
  const title = get('lesson-title');
  const content = get('lesson-content');
  const feedback = get('lesson-feedback');
  const back = get('lesson-back');
  const next = get('lesson-next');
  const answers = new Map();
  let index = 0;
  let replay = false;
  function render(focus) {
    const step = steps[index];
    const choice = answers.get(index);
    const last = index === steps.length - 1;
    get('lesson-progress').textContent = `POKER BASICS · ${index + 1} OF ${steps.length}`;
    title.textContent = step.title;
    const terms = step.terms?.map(([term, definition]) => `<dt>${term}</dt><dd>${definition}</dd>`).join('');
    const cards = step.cards ? example(step.cards[0], 'Your hole cards') + example(step.cards[1], 'Community cards') : '';
    const choices = step.choices?.map((label, number) => `<button aria-pressed="${number === choice}" data-choice="${number}">${label}</button>`).join('');
    content.innerHTML = `<p>${step.text}</p>${terms ? `<dl>${terms}</dl>` : ''}${cards}${choices ? `<p id="lesson-question"><strong>${step.question}</strong></p><div class="lesson-choices" role="group" aria-labelledby="lesson-question">${choices}</div>` : ''}`;
    feedback.textContent = step.feedback?.[choice] || '';
    back.disabled = index === 0;
    next.textContent = last ? replay ? 'Return to table' : 'Go to the table' : 'Continue';
    next.disabled = Boolean(step.question && choice !== step.correct);
    if (focus) title.focus();
  }
  function open(focus) {
    index = 0;
    answers.clear();
    layout.hidden = true;
    lesson.hidden = false;
    render(focus);
  }
  function finish() {
    try { localStorage.setItem(completionKey, 'yes'); } catch {}
    lesson.hidden = true;
    layout.hidden = false;
    (replay ? get('lesson-replay') : get('buttons').querySelector('.primary'))?.focus();
  }
  content.addEventListener('click', event => {
    const button = event.target.closest('[data-choice]');
    if (!button) return;
    const choice = Number(button.dataset.choice);
    answers.set(index, choice);
    content.querySelectorAll('[data-choice]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    feedback.textContent = steps[index].feedback[choice];
    next.disabled = choice !== steps[index].correct;
  });
  back.addEventListener('click', () => { index--; render(true); });
  next.addEventListener('click', () => {
    if (index === steps.length - 1) return finish();
    index++;
    render(true);
  });
  get('lesson-replay').addEventListener('click', () => {
    replay = true;
    open(true);
  });
  try {
    if (localStorage.getItem(completionKey) === 'yes') {
      layout.hidden = false;
      return;
    }
  } catch {}
  open(false);
}
