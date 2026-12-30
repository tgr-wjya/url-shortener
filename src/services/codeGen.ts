const ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const ALPHABET_LEN = ALPHABET.length; // 62
// Largest multiple of 62 <= 256 is 248 (4 * 62), avoiding modulo bias
const MAX_UNBIASED_BYTE = 248;

export function generateCode(length = 7): string {
  let out = "";
  const buf = new Uint8Array(length * 2);

  while (out.length < length) {
    crypto.getRandomValues(buf);
    for (const byte of buf) {
      if (byte < MAX_UNBIASED_BYTE) {
        out += ALPHABET[byte % ALPHABET_LEN];
        if (out.length === length) break;
      }
    }
  }

  return out;
}
