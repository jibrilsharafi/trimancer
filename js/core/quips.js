// Jokes about how a mage went, by the element that did it: what is said of them, and what is said of you.
export const QUIPS = {
  F: [
    ['is well done', 'You are well done'],
    ['got fired', 'You got fired'],
    ['went up in smoke', 'You went up in smoke'],
    ["couldn't take the heat", "You couldn't take the heat"],
    ['is toast', 'You are toast'],
    ['burned out early', 'You burned out early'],
  ],
  W: [
    ['sleeps with the fishes', 'You sleep with the fishes'],
    ['is all washed up', 'You are all washed up'],
    ['went down the drain', 'You went down the drain'],
    ['was in too deep', 'You were in too deep'],
    ['should have packed a towel', 'You should have packed a towel'],
    ["couldn't stay afloat", "You couldn't stay afloat"],
  ],
  E: [
    ['is six feet under', 'You are six feet under'],
    ['hit rock bottom', 'You hit rock bottom'],
    ['took you for granite', 'You took them for granite'],
    ['is pushing up daisies', 'You are pushing up daisies'],
    ['is stuck between a rock and a hard place', 'You got stuck between a rock and a hard place'],
    ['came back down to earth', 'You came back down to earth'],
  ],
};
const STORM = ['You should have checked the forecast', 'You went out with a storm', 'It was not just a drizzle'];
const SELF = ['You are your own worst enemy', 'It looked safer from the other side'];
const WIN = ['Last hat standing', 'You have the whole place to yourself', 'Nobody left to argue'];

const turn = new Map(); // where each list is, so that no line comes twice in a row
const next = list => {
  const i = turn.has(list) ? (turn.get(list) + 1) % list.length : Math.floor(Math.random() * list.length);
  turn.set(list, i);
  return list[i];
};
/** The first element gives a spell its shape, so it is the one that hits. */
const by = picks => next(QUIPS[picks[0]]);

/** "Rue sleeps with the fishes" */
export const killLine = (name, picks) => `${name} ${by(picks)[0]}`;
/** What to say to you: picks of the mage that got you, if any. */
export const deathLine = (picks, self) => (picks ? by(picks)[1] : next(self ? SELF : STORM));
export const winLine = () => next(WIN);
