import express, { type Request, type Response, Router } from 'express';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { z } from 'zod';
import { JobStore, jobPaths } from '../jobs/jobStore';
import type { JobProcessor } from '../jobs/jobProcessor';

const createJobSchema = z.object({
  filename: z.string().min(1),
  mimeType: z.string().min(1),
  filesize: z.number().positive()
});

const finalizeSchema = z.object({
  durationSeconds: z.number().positive().optional()
});

const processingOptionsSchema = z.object({
  engine: z.enum(['demucs', 'spleeter', 'mdx']),
  modelPreset: z.string().default('htdemucs'),
  outputFormat: z.enum(['wav', 'flac', 'mp3']),
  trimSilence: z.boolean().default(false)
});

export function createJobRouter(store: JobStore, processor: JobProcessor): Router {
  const router = Router();

  // Chunk uploads use raw bodies, so register prior to JSON middleware.
  router.put('/jobs/:id/chunk', async (req: Request, res: Response) => {
    try {
      const jobId = req.params.id;
      const chunkIndexHeader = req.header('x-chunk-index');
      if (!chunkIndexHeader) {
        res.status(400).json({ error: 'Missing x-chunk-index header' });
        return;
      }
      const chunkIndex = Number(chunkIndexHeader);
      if (Number.isNaN(chunkIndex) || chunkIndex < 0) {
        res.status(400).json({ error: 'Invalid chunk index' });
        return;
      }
      const chunkBytes = Number(req.header('content-length') ?? '0');
      const job = await store.registerChunk(jobId, chunkIndex, chunkBytes, req);
      res.json({ job });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.use(express.json({ limit: '32mb' }));

  router.post('/jobs', async (req: Request, res: Response) => {
    try {
      const payload = createJobSchema.parse(req.body);
      const job = await store.createJob({
        filename: payload.filename,
        mimeType: payload.mimeType,
        expectedBytes: payload.filesize
      });
      res.status(201).json({ job });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.post('/jobs/:id/finalize', async (req: Request, res: Response) => {
    try {
      const jobId = req.params.id;
      const body = finalizeSchema.parse(req.body ?? {});
      const job = await store.finalizeUpload(jobId);
      const updated = await store.updateJob(jobId, {
        metadata: {
          ...job.metadata,
          durationSeconds: body.durationSeconds ?? job.metadata.durationSeconds
        }
      });
      res.json({ job: updated });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.post('/jobs/:id/process', async (req: Request, res: Response) => {
    try {
      const jobId = req.params.id;
      const options = processingOptionsSchema.parse(req.body ?? {});
      const job = await store.assertJob(jobId);
      if (job.status !== 'uploaded' && job.status !== 'failed') {
        res.status(409).json({ error: `Job in status ${job.status} cannot start processing` });
        return;
      }
      await processor.enqueue(jobId, options);
      const updated = await store.assertJob(jobId);
      res.json({ job: updated });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.get('/jobs/:id', async (req: Request, res: Response) => {
    try {
      const job = await store.getJob(req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Job not found' });
        return;
      }
      res.json({ job });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.get('/jobs', async (_req, res) => {
    try {
      const jobs = await store.listJobs();
      res.json({ jobs });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.delete('/jobs/:id', async (req: Request, res: Response) => {
    try {
      await store.deleteJob(req.params.id);
      res.status(204).end();
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.get('/jobs/:id/download/:variant', async (req: Request, res: Response) => {
    try {
      const jobId = req.params.id;
      const variant = req.params.variant;
      if (variant !== 'vocals' && variant !== 'karaoke') {
        res.status(400).json({ error: 'Invalid download variant' });
        return;
      }
      const job = await store.assertJob(jobId);
      if (job.status !== 'completed' || !job.output) {
        res.status(409).json({ error: 'Job output not ready' });
        return;
      }
      const filename = variant === 'vocals' ? job.output.vocalFilename : job.output.karaokeFilename;
      const filePath = jobPaths.mediaFile(jobId, filename);
      const fileStats = await stat(filePath);
      res.setHeader('Content-Length', String(fileStats.size));
      res.setHeader('Content-Type', resolveMime(job.output.format));
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      const stream = createReadStream(filePath);
      stream.pipe(res);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  return router;
}

function resolveMime(format: 'wav' | 'flac' | 'mp3'): string {
  switch (format) {
    case 'wav':
      return 'audio/wav';
    case 'flac':
      return 'audio/flac';
    case 'mp3':
    default:
      return 'audio/mpeg';
  }
}
