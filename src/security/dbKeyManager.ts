import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const DB_KEY_SECURE_STORE_KEY = 'cleanswipe.db.passphrase';

async function createRandomKey(): Promise<string> {
  const randomBytes = Crypto.getRandomBytes(32);
  const buffer = Buffer.from(randomBytes);
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    buffer.toString('hex'),
  );
  return hash;
}

export async function getOrCreateDBKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(DB_KEY_SECURE_STORE_KEY);
  if (existing) {
    return existing;
  }

  const key = await createRandomKey();

  await SecureStore.setItemAsync(DB_KEY_SECURE_STORE_KEY, key, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });

  return key;
}

