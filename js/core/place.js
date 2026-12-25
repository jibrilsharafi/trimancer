// How a result is told: "4th", among "29 bots" or "28 bots, 2 humans".
export const ordinal = n => {
  const teen = n % 100 > 10 && n % 100 < 14;
  return `${n}${(!teen && ['', 'st', 'nd', 'rd'][n % 10]) || 'th'}`;
};

/** Who was in the match. A solo player is not counted, friends are all counted, you too. */
export const crowd = (total, humans) => {
  const bots = total - humans;
  return [bots > 0 && `${bots} ${bots === 1 ? 'bot' : 'bots'}`, humans > 1 && `${humans} humans`].filter(Boolean).join(', ');
};
/** People stay people when they leave and a bot goes on for them. */
export const humansIn = w => w.mages.filter(m => m.human || !m.bot).length;
