// Which country the player is in, guessed from the browser without asking any server.

/** The time zone says where the phone is; the language is only the fallback. */
function guess() {
  const here = Intl.DateTimeFormat().resolvedOptions().timeZone,
    mine = new Intl.Locale(navigator.language).maximize().region || '',
    region = code => {
      try {
        const l = new Intl.Locale('und-' + code),
          zones = l.getTimeZones ? l.getTimeZones() : l.timeZones;
        return zones && zones.includes(here) ? l.region : '';
      } catch {
        return '';
      }
    };
  if (region(mine)) return mine;
  for (let i = 0; i < 676; i++) {
    const found = region(String.fromCharCode(65 + Math.floor(i / 26), 65 + (i % 26)));
    if (found) return found;
  }
  return mine;
}

let known = null;
export function country() {
  if (known === null)
    try {
      known = cleanCountry(guess());
    } catch {
      known = '';
    }
  return known;
}

export const cleanCountry = c => (/^[A-Z]{2}$/.test(c) ? c : '');

/** "IT" becomes its flag. Windows has no flag pictures and shows the two letters. */
export const flag = c =>
  cleanCountry(c) ? String.fromCodePoint(...[...c].map(l => 0x1f1e6 + l.charCodeAt(0) - 65)) : '';
