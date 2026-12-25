import test from 'node:test';
import assert from 'node:assert/strict';
import { openRoom } from '../js/net/link.js';

/* A tiny stand-in for PeerJS: same events, no network. */
const online = new Map(),
  later = f => setImmediate(f);
class Emitter {
  handlers = {};
  on(name, f) {
    (this.handlers[name] ??= []).push(f);
  }
  emit(name, v) {
    (this.handlers[name] || []).forEach(f => f(v));
  }
}
class Conn extends Emitter {
  open = false;
  constructor(peer, options) {
    super();
    Object.assign(this, { peer }, options);
  }
  send(m) {
    const text = JSON.stringify(m);
    later(() => this.open && this.other.emit('data', JSON.parse(text)));
  }
  close() {
    for (const c of [this, this.other])
      if (c.open) {
        c.open = false;
        later(() => c.emit('close'));
      }
  }
}
let ids = 0;
class Peer extends Emitter {
  constructor(id = 'random' + ++ids) {
    super();
    this.id = id;
    const taken = online.has(id);
    if (!taken) online.set(id, this);
    later(() => (taken ? this.emit('error', { type: 'unavailable-id' }) : this.emit('open', id)));
  }
  connect(id, options) {
    const a = new Conn(id, options),
      b = new Conn(this.id, options),
      target = online.get(id);
    a.other = b;
    b.other = a;
    later(() => {
      if (!target) return this.emit('error', { type: 'peer-unavailable' });
      target.emit('connection', b);
      a.open = b.open = true;
      b.emit('open');
      a.emit('open');
    });
    return a;
  }
  destroy() {
    if (online.get(this.id) === this) online.delete(this.id);
  }
}
globalThis.Peer = Peer;
const settle = () => new Promise(r => setTimeout(r, 30));
const value = (room, id) => room.peers().find(p => p.peer === id)?.presence;

test('host and guests share values, and the host passes them on', async t => {
  const host = await openRoom('LUPO', true),
    a = await openRoom('lupo', false),
    b = await openRoom('LUPO', false);
  t.after(() => [a, b, host].forEach(r => r.leave()));
  const idA = a.peers().find(p => p.sameTab).peer;
  host.presence({ r: 'h', mp: 2 });
  a.presence({ nm: 'Ada', r: 'h', pet: 'owl', i: [1] });
  await settle();
  assert.equal(value(b, 'host').mp, 2);
  assert.equal(value(b, idA).nm, 'Ada');
  assert.equal(value(host, idA).r, 'c', 'a guest cannot claim to be the host');
  assert.equal(value(host, idA).pet, 'owl');
  assert.deepEqual(value(host, idA).i, [1]);
  assert.equal(value(b, idA).i, undefined, 'inputs go to the host only');
  host.presence({ s: 'snapshot 1' });
  await settle();
  assert.equal(value(a, 'host').s, 'snapshot 1');
  const game = { id: 7, skill: 3, custom: { name: 'Courtyard at dusk', grid: '.'.repeat(49), mages: 16 } };
  host.presence({ g: game, s: null });
  await settle();
  assert.equal(value(a, 'host').s, null, 'a new match clears the old snapshot');
  assert.deepEqual(value(a, 'host').g, game);
});

test('a fourth guest is refused, and a place opens when one leaves', async t => {
  const host = await openRoom('MARE', true),
    guests = [];
  t.after(() => [...guests, host].forEach(r => r.leave()));
  for (let i = 0; i < 3; i++) guests.push(await openRoom('MARE', false));
  await assert.rejects(openRoom('MARE', false), { code: 'full' });
  guests.pop().leave();
  await settle();
  assert.equal(host.peers().length, 3);
  guests.push(await openRoom('MARE', false));
});

test('guests are told when the host leaves', async () => {
  const host = await openRoom('SOLE', true),
    a = await openRoom('SOLE', false);
  let ended = 0;
  a.onPeers(
    () => {},
    () => ended++,
  );
  host.leave();
  await settle();
  assert.equal(ended, 1);
});

test('wrong codes and codes in use give a clear error', async t => {
  await assert.rejects(openRoom('NANA', false), { code: 'none' });
  const host = await openRoom('PINO', true);
  t.after(() => host.leave());
  await assert.rejects(openRoom('PINO', true), { code: 'taken' });
});
