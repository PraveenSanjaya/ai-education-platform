import { clearDb, startTestDb, stopTestDb } from './testUtils';
import { seedAdmin } from './seed/admin';
import { seedDictionary } from './seed/dictionary';
import { seedLessons } from './seed/lessons';
import { User } from './models/User';
import { DictionaryEntry } from './models/DictionaryEntry';
import { Lesson } from './models/Lesson';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearDb);

describe('idempotent seeding', () => {
  it('creates no duplicate admins, dictionary entries, or lessons when run twice', async () => {
    await seedAdmin();
    await seedDictionary();
    await seedLessons();

    const firstCounts = {
      admins: await User.countDocuments({ role: 'admin' }),
      words: await DictionaryEntry.countDocuments(),
      lessons: await Lesson.countDocuments(),
    };
    expect(firstCounts.admins).toBe(1);
    expect(firstCounts.words).toBeGreaterThan(200);
    expect(firstCounts.lessons).toBe(9);

    await seedAdmin();
    await seedDictionary();
    await seedLessons();

    expect(await User.countDocuments({ role: 'admin' })).toBe(firstCounts.admins);
    expect(await DictionaryEntry.countDocuments()).toBe(firstCounts.words);
    expect(await Lesson.countDocuments()).toBe(firstCounts.lessons);
  });
});
