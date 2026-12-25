import { $, show } from '../core/dom.js';
import { save, store } from '../core/save.js';

const LESSONS = [
  ['Move and aim', 'Drag on the movement side of the screen, or use WASD or the arrow keys. The little arrow beside your mage shows which way your spell will travel. Stay inside the shrinking storm to survive.'],
  ['Cast spells', 'Hold your spell button to fire whenever its cooldown ends. On keyboard the default is Space. Your first element decides whether you throw fire, water or earth. You can swap sides or rebind keys in Settings.'],
  ['Collect energy and level up', 'Gold crystals give 1 energy point (XP). Defeating mages earns more. The bar under your level fills as you collect XP. A full bar grants a level and an upgrade. Red hearts restore health. A shrine grants XP and heals you after you stand on it alone for 3 seconds.'],
  ['Build your spell', 'Choose one of the three upgrade cards when they appear. Your focus changes which stats appear more often. Levels 5 and 9 add elements to your spell. Level 13 unlocks an ultimate with its own cooldown and button (Q by default).'],
  ['Read the arena', 'Walls block projectiles. Bushes hide you until you cast or someone gets close. Ice makes you slide, lava burns, orange crystals explode and jump pads launch you out of reach. Be the last mage alive to win.'],
];

let page = 0;
let resume;

function draw() {
  const [title, body] = LESSONS[page];
  $('lesson').innerHTML = `<h3>${title}</h3><p>${body}</p>`;
  $('lessonCount').textContent = `${page + 1} / ${LESSONS.length}`;
  $('lessonBack').disabled = page === 0;
  $('lessonNext').textContent = page === LESSONS.length - 1 ? 'Finish tutorial' : 'Next';
}

export function openTutorial(next) {
  page = 0;
  resume = next;
  show('tutorial');
  draw();
  $('lessonNext').focus();
}

export function beforeMatch(next) {
  if (save.tutorialDone) next();
  else openTutorial(next);
}

export function initTutorial() {
  $('lessonBack').onclick = () => {
    if (page > 0) page--;
    draw();
  };
  $('lessonNext').onclick = () => {
    if (page < LESSONS.length - 1) {
      page++;
      draw();
      return;
    }
    save.tutorialDone = true;
    store();
    resume();
  };
}
