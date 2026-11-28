// backend/server.js
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { app, createServer } from './app.js';
import { startNoShowSweeper } from './services/queueEngine.service.js';

const server = createServer(app);

async function bootstrap() {
  await connectDB();

  // B-01: Start background no-show sweeper
  startNoShowSweeper();

  server.listen(env.PORT, () => {
    console.log(`====================================================`);
    console.log(`  Smart Hospital Backend Server`);
    console.log(`  Port: ${env.PORT}`);
    console.log(`  Environment: ${env.NODE_ENV}`);
    console.log(`  CORS Origins: ${env.CORS_ORIGIN.join(', ')}`);
    console.log(`  Socket.IO: initialized`);
    console.log(`====================================================`);
  });
}

// Start if executed directly
if (process.argv[1]?.endsWith('server.js')) {
  bootstrap();
}

export { app, server };
