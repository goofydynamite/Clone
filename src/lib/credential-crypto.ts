import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

function getKey(): Buffer {
  const key = process.env.CREDENTIAL_ENCRYPTION_KEY;
  if (!key) {
    throw new Error("CREDENTIAL_ENCRYPTION_KEY environment variable is not set");
  }
  // Key must be 32 bytes. If provided as hex (64 chars), decode it.
  // If provided as a passphrase, derive a key via SHA-256.
  if (key.length === 64 && /^[0-9a-fA-F]+$/.test(key)) {
    return Buffer.from(key, "hex");
  }
  return crypto.createHash("sha256").update(key).digest();
}

/**
 * Encrypt a plaintext string. Returns a base64 string containing IV + auth tag + ciphertext.
 */
export function encrypt(plaintext: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  // Format: iv (16) + tag (16) + ciphertext
  const result = Buffer.concat([iv, tag, encrypted]);
  return result.toString("base64");
}

/**
 * Decrypt a base64 string produced by encrypt(). Returns the original plaintext.
 * Returns the original string if decryption fails (wrong key, tampered data, or legacy plaintext).
 */
export function decrypt(ciphertext: string): string | null {
  try {
    const key = getKey();
    const data = Buffer.from(ciphertext, "base64");

    // Minimum length: IV (16) + tag (16) + at least 1 byte of ciphertext
    if (data.length < IV_LENGTH + TAG_LENGTH + 1) {
      // Likely legacy plaintext, return as-is
      return ciphertext;
    }

    const iv = data.subarray(0, IV_LENGTH);
    const tag = data.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
    const encrypted = data.subarray(IV_LENGTH + TAG_LENGTH);

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch {
    // If decryption fails, it might be legacy plaintext
    return ciphertext;
  }
}
