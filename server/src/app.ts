import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config';
import { JobStore } from './jobs/jobStore';
import { JobProcessor } from './jobs/jobProcessor';
import { createJobRouter } from './routes/jobs';
import { createVideoRouter } from './routes/video';
import { createAudioRouter } from './routes/audio';
import { SegmentStore } from './services/segmentStore';

export async function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(morgan('combined'));

  const jobStore = new JobStore();
  await jobStore.init();

  const segmentStore = new SegmentStore();
  await segmentStore.init();

  const processor = new JobProcessor(jobStore);

  app.use('/api', createJobRouter(jobStore, processor));
  app.use('/api', createVideoRouter());
  app.use('/api', createAudioRouter(segmentStore));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Periodic cleanup of completed jobs
  setInterval(() => {
    void jobStore.cleanupExpired().catch((error) => {
      console.error('Cleanup failed', error);
    });
  }, 30 * 60 * 1000).unref();

  return app;
}

