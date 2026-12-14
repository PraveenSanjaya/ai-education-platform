import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { config } from './config.js';
import { errorHandler, notFound } from './middleware/http.js';
import { makeAuthLimiter, makeLookupLimiter } from './middleware/rateLimit.js';
import { authRouter } from './routes/auth.js';
import { usersRouter } from './routes/users.js';
import { adminRouter } from './routes/admin.js';
import { dictionaryRouter } from './routes/dictionary.js';
import { wordsRouter } from './routes/words.js';
import { lessonsRouter } from './routes/lessons.js';
import { resultsRouter } from './routes/results.js';
import { grammarRouter } from './routes/grammar.js';
import { historyRouter, progressRouter } from './routes/history.js';
import { publicRouter } from './routes/public.js';

export interface AppOptions {
  /** Rate limits are on everywhere except unit tests, which register many users from one IP. */
  rateLimits?: boolean;
}

export function createApp({ rateLimits = config.nodeEnv !== 'test' }: AppOptions = {}) {
  const app = express();
  // Behind Render's proxy, req.ip must be the visitor's IP or every user would share one limit.
  if (config.nodeEnv === 'production') app.set('trust proxy', 1);
  if (rateLimits) app.locals.lookupLimiter = makeLookupLimiter();
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  // Only the configured browser origins get CORS headers; everyone else is refused by the browser.
  app.use(cors({ origin: config.clientOrigins }));
  app.use(express.json({ limit: '100kb' }));

  const version = process.env.npm_package_version ?? '1.0.0';
  app.get('/api/health', (_req, res) => {
    const dbUp = mongoose.connection.readyState === 1;
    res.status(dbUp ? 200 : 503).json({
      status: dbUp ? 'ok' : 'degraded',
      db: dbUp ? 'up' : 'down',
      version,
    });
  });

  if (rateLimits) app.use('/api/auth', makeAuthLimiter());
  app.use('/api/auth', authRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/dictionary', dictionaryRouter);
  app.use('/api/words', wordsRouter);
  app.use('/api/lessons', lessonsRouter);
  app.use('/api/results', resultsRouter);
  app.use('/api/grammar', grammarRouter);
  app.use('/api/history', historyRouter);
  app.use('/api/progress', progressRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
