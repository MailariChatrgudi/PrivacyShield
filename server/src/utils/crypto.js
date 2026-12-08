// utils/crypto.js
// Reversible AES-256-GCM authenticated encryption for monitored identifiers.
// Think of it as a locked box with a tamper-evident seal:
//   - AES-256-GCM encrypts the phone/email using ENC_KEY (32 bytes = 64 hex chars).
//   - The authentication tag detects any tampering with the stored ciphertext.
// Stored format (matching 05-DATABASE.md): "<iv_b64>:<tag_b64>:<ciphertext_b64>"

import crypto from 'crypto';
import { env } from '../config/env.js';

function getKeyBuffer(hexKey = env.encKey) {
  const buf = Buffer.from(String(hexKey), 'hex');
  if (buf.length !== 32) {
    throw new Error('ENC_KEY must be exactly 64 hex characters (32 bytes).');
  }
  return buf;
}

/**
 * Encrypt a plaintext string using AES-256-GCM.
 * @param {string} plaintext
 * @param {string} [hexKey]
 * @returns {string} iv:tag:ciphertext (base64)
 */
export function encrypt(plaintext, hexKey = env.encKey) {
  const key = getKeyBuffer(hexKey);
  const iv = crypto.randomBytes(12); // 96-bit standard IV for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypt an AES-256-GCM "iv:tag:ciphertext" payload. Throws if tampered.
 * @param {string} payload
 * @param {string} [hexKey]
 * @returns {string}
 */
export function decrypt(payload, hexKey = env.encKey) {
  const parts = String(payload || '').split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format.');
  }
  const [ivB64, tagB64, ctB64] = parts;
  const key = getKeyBuffer(hexKey);
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(ivB64, 'base64')
  );
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ctB64, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}
