// Prints a new VAPID key pair (P-256) as base64url, for Web Push (F-52).
// Usage: node scripts/vapid-keys.mjs  ->  {"publicKey":"...","privateKey":"..."}
// The private key goes into the VAPID_PRIVATE_KEY secret, never into git.
const { publicKey, privateKey } = await crypto.subtle.generateKey(
  { name: "ECDSA", namedCurve: "P-256" },
  true,
  ["sign", "verify"],
);
const raw = new Uint8Array(await crypto.subtle.exportKey("raw", publicKey));
const jwk = await crypto.subtle.exportKey("jwk", privateKey);
const base64url = (bytes) => Buffer.from(bytes).toString("base64url");
console.log(JSON.stringify({ publicKey: base64url(raw), privateKey: jwk.d }));
