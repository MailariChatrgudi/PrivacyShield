// config/db.js
// Manages the MySQL 8 connection pool using mysql2/promise.
// Why a pool? Instead of opening and closing a brand-new TCP connection for
// every SQL query, a pool keeps up to 10 connections warm and reuses them.

import mysql from 'mysql2/promise';
import { env } from './env.js';

// Create the pool pointing at the configured exposureguard database
export const pool = mysql.createPool({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.name,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
});

/**
 * Run a single parameterised SQL query and return the rows array.
 * Always pass user values in `params` (? placeholders) — never concatenate SQL strings.
 * @param {string} sql
 * @param {Array} [params]
 * @returns {Promise<any>}
 */
export async function query(sql, params = []) {
    const [rows] = await pool.execute(sql, params);
    return rows;
}

/**
 * Run multiple SQL steps inside one database transaction.
 * If `fn(conn)` throws, all changes are rolled back automatically.
 * Otherwise, changes are committed together.
 * @param {(conn: import('mysql2/promise').PoolConnection) => Promise<any>} fn
 * @returns {Promise<any>}
 */
export async function withTransaction(fn) {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const result = await fn(conn);
        await conn.commit();
        return result;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

/**
 * Check if MySQL is reachable and responding.
 * Used by GET /api/v1/health.
 * @returns {Promise<boolean>}
 */
export async function pingDb() {
    try {
        await pool.query('SELECT 1');
        return true;
    } catch {
        return false;
    }
}
