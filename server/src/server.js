// server.js
// Entry point: imports the Express app and starts the HTTP server.
// Keeping this separate from app.js means app.js can be imported by tests
// without binding a real port.

import { env } from './config/env.js';
import app from './app.js';

const server = app.listen(env.port, () => {
  console.log(
    `[ExposureGuard] Server running on http://localhost:${env.port}  (${env.nodeEnv})`
  );
});

// Graceful shutdown: close the server on SIGTERM (e.g. Ctrl-C in PowerShell)
process.on('SIGTERM', () => {
  console.log('[ExposureGuard] SIGTERM received. Shutting down...');
  server.close(() => process.exit(0));
});
