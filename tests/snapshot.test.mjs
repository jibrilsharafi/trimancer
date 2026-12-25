import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIM from '../js/sim/index.js';
import { setMeId, setNet, setWorld } from '../js/core/state.js';
import { queueEvents, snap } from '../js/net/host.js';
import { readSnap } from '../js/net/guest.js';

const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not close to ${b}`);

for (const map of SIM.ARENA.keys())
  test(`map ${map}: a guest sees the same match as the host`, () => {
    const start = { seed: 3, map, humans: ['F', 'W'] },
      host = SIM.create(start),
      guest = SIM.create(start),
      last = host.mages.length - 1,
      rocks = [...host.rocks];
    host.mages.forEach(m => (m.bot = true));
    // The last mage stands by the guest and shoots, so the largest number travels everywhere
    const strong = host.mages[last];
    strong.picks = 'FFWE';
    strong.hp = strong.max = 5000;
    host.mages[1].hp = host.mages[1].max = 5000;
    const hostNet = { ids: ['host', 'g1'], ack: {}, gone: {}, evq: [], eq: 0, sq: 0, rocks },
      guestNet = { rocks, hist: [], lastSq: -1, lastEv: 7999, pend: null };
    let biggest = 0;
    const seen = { shot: false, zone: false, event: false };
    for (let i = 0; i < 900; i++) {
      setWorld(host);
      setNet(hostNet);
      strong.x = host.mages[1].x + 5;
      strong.z = host.mages[1].z;
      SIM.step(host, {}, 1 / 60);
      queueEvents();
      host.ev.length = 0;
      if (i % 3) continue;
      const s = snap();
      biggest = Math.max(biggest, s.length);
      setWorld(guest);
      setNet(guestNet);
      setMeId(1);
      readSnap(s);
      seen.shot ||= guest.shots.some(p => p.own === last);
      seen.zone ||= guest.zones.some(z => z.own === last);
      seen.event ||= guest.ev.some(e => e.t === 'cast' && e.id === last);
      guest.ev.length = 0;
      host.mages.forEach((m, k) => {
        assert.equal(guest.mages[k].alive, m.alive);
        if (!m.alive) return;
        near(guest.mages[k].tx, m.x, 0.02);
        near(guest.mages[k].tz, m.z, 0.02);
        assert.equal(guest.mages[k].picks, m.picks);
        assert.equal(guest.mages[k].lvl, m.lvl);
      });
      assert.equal(guest.rocks.length, host.rocks.length);
    }
    assert.deepEqual(seen, { shot: true, zone: true, event: true });
    assert.ok(biggest < 8000, `${biggest} characters`);
  });

test('a guest sees what the pets do and their own timers', () => {
  const start = { seed: 3, map: 3, humans: ['F', 'W'], pets: ['golem', 'wisp'] },
    host = SIM.create(start),
    guest = SIM.create(start);
  setNet({ ids: ['host', 'g1'], ack: {}, gone: {}, evq: [], eq: 0, sq: 0, rocks: [...host.rocks] });
  setWorld(host);
  const { x, z } = host.mages[1];
  Object.assign(host.mages[1], { heat: 2, heatT: 3, last: 1, shcd: 6, mcd: 12 });
  host.ev = [
    { t: 'arrow', id: 1, by: 2, x, z },
    { t: 'mend', id: 1, x, z, d: SIM.PET.wisp.heal },
    { t: 'guard', id: 0, by: 1, x, z },
  ];
  queueEvents();
  const s = snap();
  setWorld(guest);
  setNet({ rocks: [...guest.rocks], hist: [], lastSq: -1, lastEv: 7999, pend: null });
  setMeId(1);
  readSnap(s);
  assert.deepEqual(
    guest.ev.map(e => [e.t, e.id, e.d]),
    [
      ['arrow', 1, undefined],
      ['mend', 1, SIM.PET.wisp.heal],
      ['guard', 0, undefined],
    ],
  );
  assert.equal(guest.mages[0].wait, SIM.PET.golem.every, 'the shield is down on the guest too');
  assert.equal(guest.mages[1].wait, SIM.PET.wisp.every);
  const { heatT, last, shcd, mcd } = guest.mages[1];
  [heatT, last, shcd, mcd].forEach((v, i) => near(v, [3, 1, 6, 12][i], 0.2));
});
