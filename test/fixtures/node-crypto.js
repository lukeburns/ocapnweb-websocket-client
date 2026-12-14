// Browser stand-in for the one thing @endo/ocapn takes from `node:crypto`.
export const randomBytes = length => crypto.getRandomValues(new Uint8Array(length));
export default { randomBytes };
