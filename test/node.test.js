// The netlayer on Node's global WebSocket, dialing Endo's own WebSocket
// netlayer over real sockets.
import { makePeer, within } from './_endo.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { E } from '@endo/eventual-send';
import { Far } from '@endo/pass-style';
import { websocketClient } from '../index.js';

const setup = async t => {
  const server = await makePeer();
  const client = await makePeer(websocketClient());
  t.after(() => { client.close(); server.close(); });
  return { server, client };
};

test('redeems a sturdyref, pipelines calls and receives callbacks', async t => {
  const { server, client } = await setup(t);
  server.publish('service', Far('service', {
    open: () => Far('reader', { read: () => 42 }),
    each: async (items, fn) => { for (const item of items) await E(fn)(item); },
  }));
  const service = client.redeem(server.location, 'service');
  assert.equal(await E(E(service).open()).read(), 42);
  const seen = [];
  await E(service).each(harden([1, 2]), Far('callback', x => void seen.push(x)));
  assert.deepEqual(seen, [1, 2]);
});

test('refuses a server that cannot prove it holds the key in its designator', async t => {
  const { server, client } = await setup(t);
  const impostor = await makePeer();
  t.after(() => impostor.close());
  server.publish('service', Far('service', { ping: () => 'pong' }));
  impostor.publish('service', Far('service', { ping: () => 'stolen' }));
  // The real peer's designator, but the impostor's address.
  const forged = harden({ ...server.location, hints: impostor.location.hints });
  await assert.rejects(within(E(client.redeem(forged, 'service')).ping(), 3000));
  assert.equal(await E(client.redeem(server.location, 'service')).ping(), 'pong');
});

test('takes part in a third-party handoff as the introducer', async t => {
  const { server: carol, client: alice } = await setup(t);
  const bob = await makePeer();
  t.after(() => bob.close());
  let received;
  const arrived = new Promise(resolve => { received = resolve; });
  carol.publish('notebook', Far('notebook', { reader: () => Far('reader', { read: () => 'page' }) }));
  bob.publish('inbox', Far('inbox', { take: x => void received(x) }));
  const reader = await E(alice.redeem(carol.location, 'notebook')).reader();
  await E(alice.redeem(bob.location, 'inbox')).take(reader);
  assert.equal(await within(E(await arrived).read(), 3000), 'page');
});

test('rejects locations it cannot dial', async t => {
  const { client } = await setup(t);
  const bad = harden({ type: 'ocapn-peer', transport: 'websocket', designator: 'abc', hints: { url: 'ws://127.0.0.1:1' } });
  await assert.rejects(async () => within(E(client.redeem(bad, 'x')).ping(), 3000), /32-byte public key/);
});
