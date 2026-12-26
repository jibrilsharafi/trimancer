# Working on Wizard Rage

Rules for people and coding agents. `README.md` is for players.

## Commands and folders

```sh
npm ci
npm start       # game on http://localhost:8471/, balance lab on /lab.html
npm run lan     # same, open to every device on the Wi-Fi
npm test
npm run build   # the whole game in one file, dist/wizard-rage.html
npm run tree    # redraw the spell tree of the readme
npm run banner  # redraw the title and the play button of the readme
```

| Folder | Content |
| --- | --- |
| `js/sim` | Rules, bots and maps. No browser code. All balance numbers are in `tuning.js` |
| `js/render` | 3D scene, three.js |
| `js/ui` | Menus, controls and guide |
| `js/net` | Online play over WebRTC. The device that created the game runs the match, PeerJS only introduces the devices |
| `js/lab` | Balance lab, runs hundreds of bot matches and ranks spells and elements |

## Before you push

- Run `npm test`. Every push to `main` goes online.
- Look at every screen you changed on a phone upright (390x844), a phone on its side (750x331) and a computer (1280x720). Nothing may overlap or be cut.
- The game must be fair on every screen: all show the same square metres of ground (`js/render/view.js`).
- Code, comments and commits are in English. The game speaks English, Italian, French, German and Spanish, see Languages.

## Versions

- Every push to `main` that a player can notice gets a new version: first in the list of `js/core/version.js`, and the same number in `package.json`. Without it nobody is told to reload.
- 1.0.1 for a fix, 1.1.0 for something new, 2.0.0 for a different game.
- The notes are for players: an icon, a title and one short sentence each, six at most, the most useful first. A small fix needs only the sentence.

## Buttons

The same action always has the same words, icon and style.

| Action | Words | Icon |
| --- | --- | --- |
| Go to the home screen | Home | `house` |
| Go to another screen | Back, or Back to guide, Back to lobby | `arrow` |
| Quit something that is running | Leave match, Leave duel, Leave tutorial, Leave game | `leave` |
| Share | Share result, Share invite link | `share` |
| Start playing | Play, Start match, Try... | `start` |
| Read the changes | What's new | `mark` |
| Load a newer version | Reload for version... | `mark`, on both sides |
| Delete or clear | Reset game, Clear | `bin` |

- `Done`, `Close` and `OK` are not used: say where the button goes.
- Every action button has an icon before its words. Only choices (difficulty, hat, keys) and `Cancel` have none.
- An icon has one meaning. The icons are the `<symbol>`s in `index.html`.
- `.big` (gold) is the main action, at most one on a screen. All the others are `.plain`. `.wide` fills the row.
- A choice lives in one place. Name, looks and pet are only in Mage and pet, and every other screen uses them.
- The way out of a page is at the top right.
- In `index.html` write `data-icon="house"`. When the words change while playing, use `face(button, icon, text)` from `js/core/dom.js`.
- Share buttons use `shareButton()` from `js/ui/widgets.js`, so they all answer "Copied" in the same way.

## Languages

- Write every text in English inside `t('...')` from `js/core/lang.js`. The English text is the key of `js/lang/it.js`, `fr.js`, `de.js` and `es.js`. Texts in `index.html` need no `t`.
- One key is a whole sentence. Values have a name: `t('{name} left the duel', { name })`. One and many are two keys.
- What is saved or sent to other devices stays in English, and is translated only on the screen.
- `node tools/texts.mjs` lists what each language is missing. `npm test` fails until it is all there.
- Translate the meaning and keep it as short as the English, or it does not fit on a phone.

## Texts

- Short, simple words. A verb first on buttons, without "the": "Leave match".
- Only the first word has a capital letter.
- A full sentence ends with a period. Labels, buttons and card texts do not.
- American spelling: color, center, meters.

- Jokes (`js/core/quips.js`): a known idiom that fits the element, in a few words, clear at once. No insults, no exclamation marks, none in buttons, errors or instructions.

| Say | For | Not |
| --- | --- | --- |
| match | One fight, from start to last mage | run |
| duel | One against one, best of three | |
| round | One fight of a duel | |
| game | Wizard Rage, or what friends join with a code | room |
| map | The five maps | arena |
| arena | Only the map a player draws | |
| XP | What fills the level bar | energy, experience |
| health | What a mage loses when hit | HP, life |
| device | What the player holds | phone, except for "phone on its side" |
