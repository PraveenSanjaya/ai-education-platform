import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { errorHandler, notFound } from './middleware/http.js';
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

export function createApp() {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  // Only the configured browser origins get CORS headers; everyone else is refused by the browser.
  app.use(cors({ origin: config.clientOrigins }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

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
