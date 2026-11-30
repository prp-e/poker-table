export const ranks = '234567890JQKA';
export const suits = 'CDHS';
export const deck = [...ranks].flatMap(rank => [...suits].map(suit => rank + suit));
