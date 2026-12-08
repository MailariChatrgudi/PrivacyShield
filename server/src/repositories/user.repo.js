// repositories/user.repo.js
// Pure SQL queries for the `users` table (no business logic here).

import { query } from '../config/db.js';

/**
 * Find a user by email, including password_hash (used ONLY during login).
 * @param {string} email
 */
export async function findByEmailWithPassword(email) {
  const rows = await query(
    'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

/**
 * Find a user by ID without returning password_hash.
 * @param {number} id
 */
export async function findById(id) {
  const rows = await query(
    'SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

/**
 * Insert a new user and return the safe public projection (no password_hash).
 * @param {{ name: string, email: string, passwordHash: string, role?: string }} data
 */
export async function create({ name, email, passwordHash, role = 'user' }) {
  const result = await query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [name, email, passwordHash, role]
  );
  return findById(result.insertId);
}
