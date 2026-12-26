// Jokes about how a mage went, by the element that did it: what is said of them, and what is said of you.
import { t } from './lang.js';

export const QUIPS = {
  F: [
    [t('{name} is well done'), t('You are well done')],
    [t('{name} got fired'), t('You got fired')],
    [t('{name} went up in smoke'), t('You went up in smoke')],
    [t("{name} couldn't take the heat"), t("You couldn't take the heat")],
    [t('{name} is toast'), t('You are toast')],
    [t('{name} burned out early'), t('You burned out early')],
  ],
  W: [
    [t('{name} sleeps with the fishes'), t('You sleep with the fishes')],
    [t('{name} is all washed up'), t('You are all washed up')],
    [t('{name} went down the drain'), t('You went down the drain')],
    [t('{name} was in too deep'), t('You were in too deep')],
    [t('{name} should have packed a towel'), t('You should have packed a towel')],
    [t("{name} couldn't stay afloat"), t("You couldn't stay afloat")],
  ],
  E: [
    [t('{name} is six feet under'), t('You are six feet under')],
    [t('{name} hit rock bottom'), t('You hit rock bottom')],
    [t('{name} took you for granite'), t('You took them for granite')],
    [t('{name} is pushing up daisies'), t('You are pushing up daisies')],
    [t('{name} is stuck between a rock and a hard place'), t('You got stuck between a rock and a hard place')],
    [t('{name} came back down to earth'), t('You came back down to earth')],
  ],
};
const STORM = [t('You should have checked the forecast'), t('You went out with a storm'), t('It was not just a drizzle')];
const SELF = [t('You are your own worst enemy'), t('It looked safer from the other side')];
const WIN = [t('Last hat standing'), t('You have the whole place to yourself'), t('Nobody left to argue')];

const turn = new Map(); // where each list is, so that no line comes twice in a row
const next = list => {
  const i = turn.has(list) ? (turn.get(list) + 1) % list.length : Math.floor(Math.random() * list.length);
  turn.set(list, i);
  return list[i];
};
/** The first element gives a spell its shape, so it is the one that hits. */
const by = picks => next(QUIPS[picks[0]]);

/** "Rue sleeps with the fishes" */
export const killLine = (name, picks) => by(picks)[0].replace('{name}', () => name);
/** What to say to you: picks of the mage that got you, if any. */
export const deathLine = (picks, self) => (picks ? by(picks)[1] : next(self ? SELF : STORM));
export const winLine = () => next(WIN);
