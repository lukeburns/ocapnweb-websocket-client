/** An Endo netlayer factory, as accepted by `client.registerNetlayer`. */
export type Netlayer = (handlers: any, logger: any) => unknown;

/**
 * A dial-only netlayer for Endo's "websocket" transport, for browsers and
 * any runtime with a global `WebSocket`.
 */
export function websocketClient(): Netlayer;
