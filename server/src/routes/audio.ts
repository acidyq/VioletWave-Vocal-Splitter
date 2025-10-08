import express, { Router } from 'express';
import { z } from 'zod';
import { renderSegment, segmentFileStream } from '../services/segmentRenderer';
import { SegmentStore, segmentPaths } from '../services/segmentStore';

const segmentSchema = z.object({
  url: z.string().url(),
  startMs: z.number().nonnegative(),
  endMs: z.number().positive(),
  sampleRate: z.union([z.literal(44100), z.literal(48000)]),
  channels: z.union([z.literal(1), z.literal(2)]),
  normalize: z.boolean(),
  fades: z.boolean(),
  zeroCross: z.boolean()
});

export function createAudioRouter(segmentStore: SegmentStore): Router {
  const router = Router();
  router.use(express.json({ limit: '4mb' }));

  router.post('/audio/segments', async (req, res) => {
    try {
      const payload = segmentSchema.parse(req.body);
      const manifest = await renderSegment(payload);
      await segmentStore.save(manifest);

      const files = manifest.files.map((file) => ({
        format: file.format,
        href: `/api/audio/segments/${manifest.id}/${file.filename}`,
        previewHref: `/api/audio/segments/${manifest.id}/${file.filename}?preview=1`,
        sizeBytes: file.sizeBytes,
        filename: file.filename
      }));

      res.json({
        ...manifest,
        files
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.get('/audio/segments/:id/:filename', async (req, res) => {
    try {
      const { id, filename } = req.params;
      const manifest = await segmentStore.get(id);
      if (!manifest) {
        res.status(404).json({ error: 'Segment not found' });
        return;
      }
      const file = manifest.files.find((entry) => entry.filename === filename);
      if (!file) {
        res.status(404).json({ error: 'Segment asset missing' });
        return;
      }
      res.setHeader('Content-Type', resolveSegmentMime(file.format));
      if (!('preview' in req.query)) {
        res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
      }
      const stream = segmentFileStream(segmentPaths.file(id, filename));
      stream.pipe(res);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  return router;
}

function resolveSegmentMime(format: 'wav' | 'mp3' | 'ogg'): string {
  switch (format) {
    case 'wav':
      return 'audio/wav';
    case 'ogg':
      return 'audio/ogg';
    case 'mp3':
    default:
      return 'audio/mpeg';
  }
}
