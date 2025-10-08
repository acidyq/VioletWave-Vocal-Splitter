import { createServer } from 'node:http';
import { config } from './config';
import { createApp } from './app';

async function bootstrap() {
  const app = await createApp();
  const server = createServer(app);
  server.listen(config.port, config.host, () => {
    console.log(`VioletWave API listening at http://${config.host}:${config.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});

