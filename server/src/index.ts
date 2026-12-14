import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDb } from './db.js';
import { config } from './config.js';
import { DictionaryEntry } from './models/DictionaryEntry.js';
import { seedDictionary } from './seed/dictionary.js';
import { Lesson } from './models/Lesson.js';
import { seedLessons } from './seed/lessons.js';

async function main() {
  await connectDb();
  // First run convenience: make sure the dictionary is populated.
  if ((await DictionaryEntry.estimatedDocumentCount()) === 0) await seedDictionary();
  if ((await Lesson.estimatedDocumentCount()) === 0) await seedLessons();
  const server = createApp().listen(config.port, () =>
    console.log(`API listening on :${config.port}`),
  );

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      try {
        await mongoose.disconnect();
        console.log('MongoDB disconnected');
        process.exit(0);
      } catch (err) {
        console.error('Error disconnecting MongoDB:', err);
        process.exit(1);
      }
    });
    // Safety net in case keep-alive sockets linger.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
