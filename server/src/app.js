// app.js
// Creates and configures the Express application.
// Separated from server.js so it can be imported in tests without starting a
// real HTTP server.

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { env } from './config/env.js';
import apiRouter from './routes/index.js';
import { errorHandler } from './middleware/error.js';

const app = express();

// ── Security headers (helmet sets Content-Security-Policy, X-Frame-Options, etc.)
app.use(helmet());

// ── CORS: allow requests only from the React client origin
app.use(cors({ origin: env.clientOrigin, credentials: true }));

// ── Request body parsing (preserve rawBody for webhook HMAC verification)
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);
app.use(express.urlencoded({ extended: false }));

// ── HTTP request logging (skipped in test mode to keep output clean)
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

// ── API routes
app.use('/api/v1', apiRouter);

// ── Global error handler (must be last)
app.use(errorHandler);

export default app;
