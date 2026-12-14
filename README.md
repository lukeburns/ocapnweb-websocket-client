# ocapnweb-websocket-client

A dial-only WebSocket netlayer for [Endo](https://github.com/endojs/endo)'s
[OCapN](https://ocapn.org) client, for browsers and any runtime with a global
`WebSocket`.

`@endo/ocapn` ships a WebSocket netlayer for Node.js, which listens as well as
dials and needs the `ws` package. A web page cannot listen. This package is
the dialing half of the same netlayer on the standard `WebSocket`, so a page
can connect to peers that use Endo's (transport name `websocket`).

**Status: 0.1, experimental, not security-reviewed.** Tested against
`@endo/ocapn` 1.1.1 only.

## Use

With [ocapnweb](https://github.com/lukeburns/ocapnweb):

```js
import { makePeer } from 'ocapnweb/peer';
import { websocketClient } from 'ocapnweb-websocket-client';

const peer = await makePeer(websocketClient());
const service = peer.ref(uri);
```

With Endo directly:

```js
import '@endo/init';
import { makeClient } from '@endo/ocapn';
import { websocketClient } from 'ocapnweb-websocket-client';

const client = makeClient();
await client.registerNetlayer(websocketClient());
```

`@endo/ocapn` imports `randomBytes` from `node:crypto`. When bundling for a
browser, alias `node:crypto` to a module that exports it
(`ocapnweb/shims/node-crypto`, or `test/fixtures/node-crypto.js` here).

## What it does and does not do

- Before any OCapN traffic it sends a random challenge and checks the
  server's signature against the public key in the address it dialed. A
  server that does not hold that key is refused.
- It does not encrypt. Use `wss://` addresses where that matters.
- Nobody can dial this peer. Objects it exports can be called over
  connections it opened. It can introduce two other peers to each other and
  can receive an introduction; an object hosted in the page can be handed to
  a third party only if that party is already connected to the page.
- It makes a new identity each time it is created.
- `@endo/ocapn` does not export its Syrup codec, so the two handshake records
  are encoded and decoded by hand in `index.js`.

## Tests

```sh
npm test
```

Runs against real `@endo/ocapn` peers over real WebSocket connections, on
Node's `WebSocket` and in headless Chromium
(`npx playwright-core install chromium`; skipped if absent).

## License

[Apache-2.0](LICENSE). `index.js` is derived from
`src/netlayers/websocket.js` in `@endo/ocapn`, copyright Endo Contributors.
Changes: reduced to the dialing half, ported from `ws` to the standard
`WebSocket`, handshake records encoded by hand.

Security reports: use "Report a vulnerability" on this repository's Security
tab. Problems in the protocol or in Endo's own netlayer belong at
https://github.com/endojs/endo/security.
