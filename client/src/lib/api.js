// lib/api.js
// Axios instance used by every page and component.
// Two jobs:
//   1. Automatically add the JWT from localStorage to every request header.
//   2. Unwrap the { success, data } envelope so callers receive `data` directly.
//      On error, it throws an object with { code, message } from the envelope.

import axios from 'axios';
import { API_BASE_URL } from './config.js';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach the Bearer token if one is stored ──────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('eg_token'); // eg = ExposureGuard
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: unwrap envelope or throw structured error ─────────
api.interceptors.response.use(
  (response) => {
    // Server always returns { success: true, data: ... } on 2xx
    return response.data.data;
  },
  (err) => {
    // Server always returns { success: false, error: { code, message } }
    const serverError = err.response?.data?.error;
    return Promise.reject(
      serverError || { code: 'NETWORK_ERROR', message: err.message }
    );
  }
);

export default api;
