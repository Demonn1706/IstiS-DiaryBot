const encoder = new TextEncoder();

function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function fromB64url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function concat(...arrays) {
  const length = arrays.reduce((sum, item) => sum + item.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const item of arrays) {
    output.set(item, offset);
    offset += item.length;
  }
  return output;
}

async function hkdf(input, salt, info, length) {
  const key = await crypto.subtle.importKey("raw", input, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({
    name: "HKDF",
    hash: "SHA-256",
    salt,
    info: typeof info === "string" ? encoder.encode(info) : info
  }, key, length * 8));
}

function jsonPart(value) {
  return b64url(encoder.encode(JSON.stringify(value)));
}

async function makeVapidToken(endpoint, vapid) {
  const audience = new URL(endpoint).origin;
  const header = jsonPart({ typ: "JWT", alg: "ES256" });
  const payload = jsonPart({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: "https://github.com/Demonn1706/IstiS-DiaryBot"
  });
  const unsigned = header + "." + payload;
  const privateKey = await crypto.subtle.importKey(
    "jwk",
    vapid.privateJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const signature = new Uint8Array(await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    privateKey,
    encoder.encode(unsigned)
  ));
  return unsigned + "." + b64url(signature);
}

async function encryptPayload(subscription, vapid, payload) {
  const clientPublic = fromB64url(subscription.keys.p256dh);
  const authSecret = fromB64url(subscription.keys.auth);

  const ephemeral = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );
  const clientKey = await crypto.subtle.importKey(
    "raw",
    clientPublic,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "ECDH", public: clientKey },
    ephemeral.privateKey,
    256
  ));
  const serverPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));
  const keyInfo = concat(
    encoder.encode("WebPush: info\0"),
    clientPublic,
    serverPublic
  );
  const inputKey = await hkdf(sharedSecret, authSecret, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(inputKey, salt, "Content-Encoding: aes128gcm\0", 16);
  const nonce = await hkdf(inputKey, salt, "Content-Encoding: nonce\0", 12);
  const aesKey = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plaintext = concat(encoder.encode(JSON.stringify(payload)), new Uint8Array([2]));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce, tagLength: 128 },
    aesKey,
    plaintext
  ));
  const recordSize = new Uint8Array([0, 0, 16, 0]);
  const keyLength = new Uint8Array([serverPublic.length]);
  return concat(salt, recordSize, keyLength, serverPublic, ciphertext);
}

export async function sendWebPushNotifications(env, events) {
  if (!events.length || !env.DIARY_STATE) return;
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("owner-diary"));
  const response = await stub.fetch("https://diary-state/push/data");
  if (!response.ok) throw new Error("Не удалось получить настройки push");
  const data = await response.json();
  if (!data.vapid || !data.subscriptions?.length) return;

  const lines = events.map(event => {
    if (event.kind === "mark") return "Новая оценка: " + event.item.mark + " — " + event.item.subject;
    if (event.kind === "dot") return "Новая точка: " + event.item.subject;
    return "Пропуск: " + event.item.type + " — " + event.item.subject;
  });
  const payload = {
    title: "IstiS — дневник",
    body: lines.slice(0, 5).join("\n") + (lines.length > 5 ? "\nИ ещё событий: " + (lines.length - 5) : ""),
    url: "/app"
  };

  for (const subscription of data.subscriptions) {
    try {
      const body = await encryptPayload(subscription, data.vapid, payload);
      const token = await makeVapidToken(subscription.endpoint, data.vapid);
      const result = await fetch(subscription.endpoint, {
        method: "POST",
        headers: {
          "Authorization": "vapid t=" + token + ", k=" + data.vapid.publicKey,
          "Content-Encoding": "aes128gcm",
          "Content-Type": "application/octet-stream",
          "TTL": "86400",
          "Urgency": "high"
        },
        body
      });
      if (result.status === 404 || result.status === 410) {
        await stub.fetch("https://diary-state/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint })
        });
      } else if (!result.ok) {
        console.warn("Web push delivery returned HTTP", result.status);
      }
    } catch (error) {
      console.warn("Web push delivery failed:", error?.message ?? "unknown error");
    }
  }
}
