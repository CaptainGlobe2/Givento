const DEFAULT_TRANSPORT_SEED = 'givento_store_transport_aes256_gcm_v1_2026';

export interface EncryptedEnvelope {
  _enc: 1;
  iv: string;
  data: string;
}

let cachedAesKeyPromise: Promise<CryptoKey> | null = null;

function getSeedString(): string {
  const envSeed = (process.env['NEXT_PUBLIC_PAYLOAD_TRANSPORT_KEY'] || '').trim();
  return envSeed || DEFAULT_TRANSPORT_SEED;
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function getAesKey(): Promise<CryptoKey> {
  if (cachedAesKeyPromise) return cachedAesKeyPromise;
  cachedAesKeyPromise = (async () => {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
      throw new Error('WebCrypto subtle API unavailable');
    }
    const rawSeed = new TextEncoder().encode(getSeedString());
    const digest = await subtle.digest('SHA-256', rawSeed);
    return subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  })();
  return cachedAesKeyPromise;
}

export function isEncryptedEnvelope(val: unknown): val is EncryptedEnvelope {
  return Boolean(
    val &&
      typeof val === 'object' &&
      (val as EncryptedEnvelope)._enc === 1 &&
      typeof (val as EncryptedEnvelope).iv === 'string' &&
      typeof (val as EncryptedEnvelope).data === 'string'
  );
}

export async function encryptApiPayload<T>(payload: T): Promise<EncryptedEnvelope | T> {
  try {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return payload;
    const key = await getAesKey();
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(payload));
    const cipherBuffer = await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
    return {
      _enc: 1,
      iv: bytesToBase64(iv),
      data: bytesToBase64(new Uint8Array(cipherBuffer)),
    };
  } catch {
    return payload;
  }
}

export async function decryptApiResponse<T = unknown>(raw: unknown): Promise<T> {
  if (!isEncryptedEnvelope(raw)) {
    return raw as T;
  }
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Cannot decrypt API payload without WebCrypto');
  }
  const key = await getAesKey();
  const iv = base64ToBytes(raw.iv);
  const cipherBytes = base64ToBytes(raw.data);
  const plainBuffer = await subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    key,
    new Uint8Array(cipherBytes)
  );
  const text = new TextDecoder().decode(plainBuffer);
  return JSON.parse(text) as T;
}
