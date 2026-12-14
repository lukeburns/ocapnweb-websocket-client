// Plain @endo/ocapn peers for the tests. No ocapnweb here: this package only
// has to satisfy Endo's netlayer contract.
import '@endo/init';
import { makeClient, swissnumFromBytes } from '@endo/ocapn';
import { makeWebSocketNetLayer } from '@endo/ocapn/netlayer/ws';

const quiet = harden({ log() {}, info() {}, error() {} });
const swiss = name => swissnumFromBytes(new TextEncoder().encode(name));

/** @param {Function} [makeNetlayer] defaults to Endo's listening netlayer */
export const makePeer = async (
  makeNetlayer = (handlers, logger) => makeWebSocketNetLayer({ handlers, logger }),
) => {
  const client = makeClient({ logger: quiet });
  const { location } = await client.registerNetlayer(makeNetlayer);
  return {
    location,
    publish: (name, object) => client.registerSturdyRef(name, object),
    redeem: (where, name) => client.enlivenSturdyRef(client.makeSturdyRef(where, swiss(name))),
    close: () => client.shutdown(),
  };
};

export const within = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(Error(`timed out after ${ms}ms`)), ms)),
  ]);
