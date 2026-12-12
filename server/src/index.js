import { config } from './config.js';
import { connectDb, disconnectDb } from './db.js';
import { createApp } from './app.js';
import { scheduleEscalation } from './jobs/escalation.js';
import { getSettings } from './models/index.js';

await connectDb();
await getSettings();
const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`[mindora] API listening on http://localhost:${config.port}`);
});
const task = scheduleEscalation();

async function shutdown() {
  task.stop();
  server.close();
  await disconnectDb();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
