export const ranks = '234567890JQKA';
export const suits = 'CDHS';
export const deck = [...ranks].flatMap(rank => [...suits].map(suit => rank + suit));
export const handNames = ['High card', 'One pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
export const streets = ['Preflop', 'Flop', 'Turn', 'River'];
export function compare(a, b) {
  for (let index = 0; index < a.length; index++) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return 0;
}
function scoreFive(cards) {
  const values = cards.map(card => ranks.indexOf(card[0]) + 2).sort((a, b) => b - a);
  const unique = [...new Set(values)];
  const groups = unique.map(value => [values.filter(rank => rank === value).length, value]);
  groups.sort(([countA, rankA], [countB, rankB]) => countB - countA || rankB - rankA);
  const [[first, high], [second, low]] = groups;
  const flush = cards.every(card => card[1] === cards[0][1]);
  const straight = unique.length === 5 && (values[0] - values[4] === 4 ? values[0] : values.join() === '14,5,4,3,2' ? 5 : 0);
  if (straight && flush) return [8, straight];
  if (first === 4) return [7, high, low];
  if (first === 3 && second === 2) return [6, high, low];
  if (flush) return [5, ...values];
  if (straight) return [4, straight];
  if (first === 3) return [3, ...groups.map(group => group[1])];
  if (first === 2 && second === 2) return [2, high, low, groups[2][1]];
  if (first === 2) return [1, ...groups.map(group => group[1])];
  return [0, ...values];
}
export function bestHand(cards) {
  let best;
  function visit(start, selected) {
    if (selected.length === 5) {
      const score = scoreFive(selected);
      if (!best || compare(score, best.score) > 0) best = {score, cards: selected, name: score[0] === 8 && score[1] === 14 ? 'Royal flush' : handNames[score[0]]};
      return;
    }
    for (let index = start; index <= cards.length - (5 - selected.length); index++) {
      visit(index + 1, [...selected, cards[index]]);
    }
  }
  visit(0, []);
  return best;
}
export class Table {
  players = ['You', 'Avery', 'Jordan', 'Morgan'].map(name => ({name, chips: 400, cards: [], status: 'Ready', net: 0}));
  board = [];
  phase = 'ready';
  button = 3;
  number = 0;
  actor = -1;
  log = [];
  get pot() { return this.players.reduce((sum, player) => sum + (player.total || 0), 0); }
  get live() { return this.players.filter(player => player.cards.length && !player.folded); }
  get step() { return this.street < 2 ? 20 : 40; }
  get canDeal() { return this.players[0].chips > 0 && this.players.filter(player => player.chips > 0).length >= 2; }
  order(after) {
    return this.players.map((_, index) => (after + 1 + index) % this.players.length);
  }
  deal(random = Math.random) {
    if (this.phase === 'playing' || !this.canDeal) return;
    this.phase = 'playing';
    this.number++;
    this.street = 0;
    this.board = [];
    this.log = [];
    this.shoe = [...deck];
    for (let index = this.shoe.length - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1));
      [this.shoe[index], this.shoe[other]] = [this.shoe[other], this.shoe[index]];
    }
    for (const player of this.players) {
      Object.assign(player, {cards: [], total: 0, wager: 0, net: 0, folded: false, start: player.chips, status: player.chips ? 'In hand' : 'Sitting out'});
    }
    this.button = this.order(this.button).find(index => this.players[index].chips > 0);
    const seated = this.order(this.button).filter(index => this.players[index].chips > 0);
    const headsUp = seated.length === 2;
    const small = headsUp ? this.button : seated[0];
    const big = seated[headsUp ? 0 : 1];
    for (let card = 0; card < 2; card++) {
      for (const index of seated) this.players[index].cards.push(this.shoe.pop());
    }
    this.price = 20;
    this.raises = 0;
    this.pending = new Set(seated);
    for (const [index, amount, name] of [[small, 10, 'small blind'], [big, 20, 'big blind']]) {
      const paid = this.pay(this.players[index], amount);
      this.players[index].status = `${name} · ${paid}`;
      this.log.push(`${this.players[index].name} posted the ${paid} ${name}.`);
    }
    this.advance(big);
  }
  pay(player, amount) {
    const paid = Math.min(player.chips, amount);
    player.chips -= paid;
    player.wager += paid;
    player.total += paid;
    return paid;
  }
  options() {
    const player = this.players[this.actor];
    if (this.phase !== 'playing' || !player) return null;
    const owed = Math.max(0, this.price - player.wager);
    const canRaise = this.raises < 4 && player.chips >= owed + this.step && this.live.some(other => other !== player && other.chips > 0);
    return {call: Math.min(owed, player.chips), raise: canRaise ? owed + this.step : 0, price: this.price};
  }
  act(action) {
    const options = this.options();
    if (!options || !['fold', 'call', 'raise'].includes(action) || (action === 'raise' && !options.raise)) return;
    const index = this.actor;
    const player = this.players[index];
    this.pending.delete(index);
    if (action === 'fold') {
      player.folded = true;
      player.status = 'Folded';
    } else if (action === 'raise') {
      this.pay(player, options.raise);
      this.price = player.wager;
      this.raises++;
      this.pending = new Set(this.order(index).filter(seat => seat !== index && this.live.includes(this.players[seat])));
      player.status = `${options.price ? 'Raised to' : 'Bet'} ${this.price}`;
    } else {
      this.pay(player, options.call);
      player.status = options.call ? `Called ${options.call}` : 'Checked';
    }
    if (!player.chips && !player.folded) player.status += ' · all-in';
    this.log.push(`${player.name} · ${player.status}`);
    this.advance(index);
  }
  advance(after) {
    if (this.live.length === 1) {
      this.settle();
      return;
    }
    const funded = this.live.filter(player => player.chips > 0);
    this.actor = this.order(after).find(index => {
      const player = this.players[index];
      if (!this.pending.has(index) || player.folded || !player.chips) return false;
      const price = funded.length === 1 ? Math.max(...this.players.filter(other => other !== player).map(other => other.wager)) : this.price;
      if (funded.length === 1) this.price = price;
      return funded.length > 1 || player.wager < price;
    }) ?? -1;
    if (this.actor >= 0) return;
    if (this.street === 3) {
      this.settle();
      return;
    }
    this.street++;
    this.shoe.pop();
    const count = this.street === 1 ? 3 : 1;
    for (let index = 0; index < count; index++) this.board.push(this.shoe.pop());
    this.log.push(`Dealer dealt the ${streets[this.street].toLowerCase()}.`);
    this.price = 0;
    this.raises = 0;
    this.players.forEach(player => { player.wager = 0; });
    this.pending = new Set(this.order(this.button).filter(index => this.live.includes(this.players[index])));
    this.advance(this.button);
  }
  settle() {
    this.phase = 'result';
    this.actor = -1;
    this.showdown = this.live.length > 1;
    this.awards = new Map();
    for (const player of this.live) player.hand = this.showdown ? bestHand([...player.cards, ...this.board]) : null;
    let previous = 0;
    const levels = [...new Set(this.players.map(player => player.total))].sort((a, b) => a - b);
    for (const level of levels) {
      if (!level) continue;
      const contributors = this.players.filter(player => player.total >= level);
      const amount = (level - previous) * contributors.length;
      previous = level;
      const eligible = this.order(this.button).map(index => this.players[index]).filter(player => contributors.includes(player) && !player.folded);
      const best = eligible.reduce((top, player) => top && (!this.showdown || compare(top.hand.score, player.hand.score) >= 0) ? top : player, null);
      const winners = contributors.length === 1 || !eligible.length ? contributors : eligible.filter(player => !this.showdown || compare(player.hand.score, best.hand.score) === 0);
      winners.forEach((player, index) => {
        const share = Math.floor(amount / winners.length) + Number(index < amount % winners.length);
        player.chips += share;
        if (contributors.length > 1 && eligible.length) this.awards.set(player, (this.awards.get(player) || 0) + share);
      });
    }
    this.players.forEach(player => { player.net = player.chips - player.start; });
    this.result = [...this.awards].map(([player, amount]) => `${player.name} won ${amount}${player.hand ? ` with ${player.hand.name.toLowerCase()}` : ''}`).join(' · ') || 'Uncalled chips returned';
    this.log.push(this.result);
  }
  computer(random = Math.random) {
    const options = this.options();
    if (!options || this.actor === 0) return;
    const player = this.players[this.actor];
    const [first, second] = player.cards.map(card => ranks.indexOf(card[0]));
    const hand = bestHand([...player.cards, ...this.board]);
    const strength = hand ? hand.score[0] * 0.15 + Math.max(first, second) / 75 : (first + second) / 42 + (first === second ? 0.25 : 0) + (player.cards[0][1] === player.cards[1][1] ? 0.08 : 0);
    const decision = strength + random() * 0.55;
    if (options.raise && decision > 0.92) this.act('raise');
    else if (options.call && decision < (this.street ? 0.42 : 0.48)) this.act('fold');
    else this.act('call');
  }
}
