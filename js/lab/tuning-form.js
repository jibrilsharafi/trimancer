// Number fields for every tuning value, grouped by what they do.
import { DEFAULTS, ULT } from '../sim/index.js';
import { EL, STEP, UPS } from '../core/content.js';

const PART = { speed: 'speed', r: 'width', cd: 'cooldown, s', range: 'range, m' };
const SECTIONS = [
  [
    'General',
    /^(power|heal|ultCooldown)$/,
    ([k]) => ({ power: 'All spell damage', heal: 'Heart healing', ultCooldown: 'Ultimate cooldown, s' })[k],
  ],
  ['Help with aiming, degrees', /^aim\./, ([, k]) => ({ keys: 'Keyboard', touch: 'Touch' })[k]],
  ['First element, flight', /^form\./, ([, e, k]) => `${EL[e]} ${PART[k]}`],
  ['Damage, direct hit', /^dmg\.hit\./, ([, , e]) => STEP[0][e]],
  ['Damage, first blast', /^dmg\.burst\./, ([, , e]) => STEP[0][e]],
  ['Damage, second element', /^dmg\.second\./, ([, , e]) => STEP[1][e]],
  ['Damage, third element', /^dmg\.third\./, ([, , e]) => STEP[2][e]],
  [
    'Styles, per element owned',
    /^style\./,
    ([, k]) => ({ heat: 'Damage per heat stack', flow: 'Healing in own water', shield: 'Shield points' })[k],
  ],
  ['Gain per upgrade level', /^up\.(?!hp)/, ([, k]) => (k === 'style' ? 'Style' : UPS[k][0])],
  ['Ultimate damage, 1 is normal', /^ult\./, ([, k]) => `${ULT[k]}`],
];
const KEY = 'wizard-rage.lab',
  OLD_KEY = 'trimancer.lab'; // changes saved before the game was renamed

export function tuningForm(root, onChange) {
  let changes = {};
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '{}');
    for (const k in saved) if (k in DEFAULTS && Number.isFinite(saved[k])) changes[k] = saved[k];
  } catch {}
  const inputs = new Map();
  const update = () => {
    for (const [path, input] of inputs) input.parentElement.classList.toggle('changed', path in changes);
    try {
      localStorage.setItem(KEY, JSON.stringify(changes));
    } catch {}
    onChange(changes);
  };
  for (const [title, match, label] of SECTIONS) {
    const box = document.createElement('details'),
      head = document.createElement('summary');
    head.textContent = title;
    box.append(head);
    for (const path of Object.keys(DEFAULTS).filter(p => match.test(p))) {
      const row = document.createElement('label'),
        name = document.createElement('span'),
        input = document.createElement('input');
      name.textContent = label(path.split('.'));
      Object.assign(input, { type: 'number', step: 'any', min: 0, value: changes[path] ?? DEFAULTS[path] });
      input.title = `Current value ${DEFAULTS[path]}`;
      input.oninput = () => {
        const v = input.valueAsNumber,
          bad =
            !Number.isFinite(v) ||
            v < 0 ||
            (v === 0 && /(cd|speed|range|ultCooldown)$/.test(path) && !path.startsWith('up.'));
        input.setCustomValidity(bad ? 'Enter a number above zero' : '');
        if (bad || v === DEFAULTS[path]) delete changes[path];
        else changes[path] = v;
        update();
      };
      if (path in changes) box.open = true;
      row.append(name, input);
      box.append(row);
      inputs.set(path, input);
    }
    root.append(box);
  }
  update();
  return {
    reset() {
      changes = {};
      for (const [path, input] of inputs) {
        input.value = DEFAULTS[path];
        input.setCustomValidity('');
      }
      update();
    },
  };
}
