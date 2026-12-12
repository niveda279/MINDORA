import { connectDb, disconnectDb } from '../src/db.js';
import { setAiProvider } from '../src/services/ai.js';
import { seedDatabase, DEMO_PASSWORD } from './buildSeed.js';

setAiProvider(async () => null); // seeding never calls the AI
try {
  await connectDb();
} catch (err) {
  console.error(`[seed] Could not open the database: ${err.message}\n[seed] If you use the embedded database, stop the running server first, then run the seed again.`);
  process.exit(1);
}
const t = Date.now();
const res = await seedDatabase({ log: (m) => console.log(`[seed] ${m}`) });
console.log(`[seed] ${res.students} students seeded in ${Date.now() - t} ms. Demo password for every seeded account: ${DEMO_PASSWORD}`);
await disconnectDb();
