// How a mage is named on screen: bots get a robot, people their flag.
import { flag } from './country.js';

export function label(m) {
  const mark = m.human ? flag(m.country) : m.bot && !m.dummy ? '\u{1F916}' : '';
  return mark ? `${mark} ${m.name}` : m.name;
}
