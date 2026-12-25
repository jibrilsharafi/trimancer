<div align="center">

# Wizard Rage

**Up to 100 mages, one storm. You cast where you walk.**

A battle royale you play with one thumb, straight in the browser. Nothing to install, no account.

### [▶ Play now](https://jibrilsharafi.github.io/wizard-rage/)

<a href="https://jibrilsharafi.github.io/wizard-rage/"><img src="docs/battle.gif" alt="Mages trading spells and ultimates in a snowy field and between lava rivers" width="640"></a>

</div>

## Mix three elements

Start with fire, water or earth and add more as you level up. The order matters, so three picks make **27 different spells**, and a fourth unlocks your ultimate. Elements also react with each other on the ground and on your enemies, into steam, magma and shattering ice. Three of the same give up the reactions and hit harder.

<div align="center">
<img src="docs/spell-tree.svg" alt="Spell tree: fire, water and earth branch into 27 spells, and a fourth element adds one of 15 ultimates" width="880">
</div>

## Pick your arena

| Wildlands | Labyrinth | Lava Isles |
| :---: | :---: | :---: |
| <img src="docs/wildlands.jpg" alt="A steam blast on the snow" width="240"> | <img src="docs/labyrinth.jpg" alt="Tidal waves between hedges" width="240"> | <img src="docs/lava-isles.jpg" alt="Ice spikes next to a lava river" width="240"> |

- **Five maps**, from a 12-mage Courtyard to 100 mages in the Wildlands, each with its own walls, lava, ice, bushes and jump pads
- **Bots from Easy to Master**, marked with 🤖
- **Win to go on**: beating a difficulty opens the next one on that map, and the first win opens the next map
- **Your own arena**: beat Master and paint walls, lava, ice and shrines on a grid, then play it alone or with friends
- **A pet that helps**: an owl that points at the nearest enemy, an elf with a bow, a healing wisp or a golem that blocks spells
- **Up to four friends** in the same match, everyone against everyone
- **A guide in the game** with the spell tree, where you can try every spell and every ultimate

## Play with friends

Tap **Play online**, create a game and send the invite link. Phones connect directly to each other over WebRTC, and the phone that created the game runs the match, so keep that page open. [PeerJS](https://peerjs.com) only introduces the phones to each other.

## Develop

```sh
npm ci
npm start      # game on http://localhost:8471/, balance lab on /lab.html
npm run lan    # same, open to every device on the Wi-Fi
npm test
npm run build  # the whole game in one file, dist/wizard-rage.html
npm run tree   # redraw the spell tree above
```

| Folder | Content |
| --- | --- |
| `js/sim` | Rules, bots and maps. No browser code. All balance numbers are in `tuning.js` |
| `js/render` | 3D scene, three.js |
| `js/ui` | Menus, controls and guide |
| `js/net` | Online play |
| `js/lab` | Balance lab, runs hundreds of bot matches and ranks spells and elements |

Every push to `main` is tested and published. The rules for code, buttons and texts are in [AGENTS.md](AGENTS.md).

## License

Made by [Jibril Sharafi](https://github.com/jibrilsharafi). Free to use, change and share under the [MIT license](LICENSE).
