// e2e/start-test-backend.js
import { MongoMemoryServer } from '../backend/node_modules/mongodb-memory-server/index.js';
import mongoose from '../backend/node_modules/mongoose/index.js';

process.env.PORT = process.env.PORT || '5099';
process.env.NODE_ENV = 'development';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'e2e_test_jwt_secret_key';
process.env.HOSPITAL_TZ = 'Asia/Kolkata';

const mongoServer = await MongoMemoryServer.create();
process.env.MONGO_URI = mongoServer.getUri();

const { app, createServer } = await import('../backend/app.js');
const { seedDatabase } = await import('../backend/scripts/seed.js');
const { startNoShowSweeper, stopNoShowSweeper } = await import('../backend/services/queueEngine.service.js');

await mongoose.connect(process.env.MONGO_URI);
await seedDatabase();
startNoShowSweeper(60000);

const server = createServer(app);
const port = parseInt(process.env.PORT, 10) || 5000;

server.listen(port, '127.0.0.1', () => {
  console.log(`[E2E Backend] Listening on http://127.0.0.1:${port}`);
});

async function shutdown() {
  stopNoShowSweeper();
  await mongoose.disconnect();
  await mongoServer.stop();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
