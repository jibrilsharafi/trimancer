# Trimancer

A mage battle royale for the phone browser. Walk with one thumb, cast where you walk, and mix fire, water and earth into 27 spells. Play against bots or with up to three friends.

**[Play now](https://jibrilsharafi.github.io/trimancer/)**

## Play with friends

Tap Friends, create a game and send the invite link. Phones connect directly to each other over WebRTC, and the phone that created the game runs the match, so keep that page open. [PeerJS](https://peerjs.com) only introduces the phones to each other.

## Develop

```sh
npm ci
npm start      # game on http://localhost:8471/, balance lab on /lab.html
npm run lan    # same, open to every device on the Wi-Fi
npm test
npm run build  # the whole game in one file, dist/trimancer.html
```

| Folder | Content |
| --- | --- |
| `js/sim` | Rules, bots and maps. No browser code. All balance numbers are in `tuning.js` |
| `js/render` | 3D scene, three.js |
| `js/ui` | Menus, controls and guide |
| `js/net` | Online play |
| `js/lab` | Balance lab, runs hundreds of bot matches and ranks spells and elements |

Every push to `main` is tested and published.
