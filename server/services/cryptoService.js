const crypto = require('crypto');

// Derive 32-byte key from ENCRYPTION_SECRET
function getKey() {
  const secret = process.env.ENCRYPTION_SECRET || 'default_wp_autoflow_secret_key_32_chars!';
  return crypto.createHash('sha256').update(secret).digest();
}

function encrypt(text) {
  if (!text) return text;
  try {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', getKey(), iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return `${iv.toString('hex')}:${encrypted}`;
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt secret');
  }
}

function decrypt(encryptedText) {
  if (!encryptedText) return encryptedText;
  try {
    // If not in iv:ciphertext format, return as is (for backwards compatibility/plain text)
    if (!encryptedText.includes(':')) {
      return encryptedText;
    }
    const [ivHex, ciphertext] = encryptedText.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', getKey(), iv);
    let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    return encryptedText; // Fallback
  }
}

module.exports = {
  encrypt,
  decrypt
};
