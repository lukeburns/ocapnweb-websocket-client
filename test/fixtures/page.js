// Runs in the browser, bundled by test/browser.test.js.
import '@endo/init';
import { E } from '@endo/eventual-send';
import { Far } from '@endo/pass-style';
import { makeClient, swissnumFromBytes } from '@endo/ocapn';
import { websocketClient } from '../../index.js';

const run = async () => {
  const location = JSON.parse(new URLSearchParams(window.location.search).get('location'));
  const client = makeClient({ logger: harden({ log() {}, info() {}, error() {} }) });
  await client.registerNetlayer(websocketClient());
  const service = client.enlivenSturdyRef(
    client.makeSturdyRef(harden(location), swissnumFromBytes(new TextEncoder().encode('service'))),
  );
  const seen = [];
  const pipelined = await E(E(service).open()).read();
  await E(service).each(harden([1, 2, 3]), Far('callback', x => void seen.push(x * 2)));
  client.shutdown();
  return { pipelined, callbacks: seen };
};

run().then(
  report => { window.report = report; },
  error => { window.report = { failed: String((error && error.stack) || error) }; },
);
