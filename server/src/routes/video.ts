import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import express, { Router } from 'express';
import { z } from 'zod';
import { fetchVideoInfo, streamAudioPreview } from '../services/ytDlp';

const infoSchema = z.object({
  url: z.string().url()
});

const previewSchema = z.object({
  source: z.string().url(),
  format: z.enum(['mp3', 'wav', 'ogg']).default('mp3')
});

export function createVideoRouter(): Router {
  const router = Router();
  router.use(express.json({ limit: '2mb' }));

  router.post('/video/video-info', async (req, res) => {
    try {
      const payload = infoSchema.parse(req.body);
      const info = await fetchVideoInfo(payload.url);
      const mapped = {
        url: payload.url,
        title: info.title ?? null,
        thumbnail: info.thumbnail ?? null,
        duration: info.duration ?? null,
        uploader: info.uploader ?? null,
        view_count: info.view_count ?? null,
        upload_date: info.upload_date ?? null,
        videoFormats: (info.formats ?? [])
          .filter((format) => format.vcodec && format.vcodec !== 'none')
          .map((format) => ({
            format_id: format.format_id,
            ext: format.ext,
            quality: format.format_note ?? '',
            filesize: format.filesize ?? null,
            url: format.url ?? '',
            vcodec: format.vcodec ?? '',
            acodec: format.acodec ?? '',
            fps: format.fps ?? null,
            format_note: format.format_note ?? ''
          })),
        audioFormats: (info.formats ?? [])
          .filter((format) => !format.vcodec || format.vcodec === 'none')
          .map((format) => ({
            format_id: format.format_id,
            ext: format.ext,
            label: `${format.format_note ?? format.ext} ${format.abr ? `(${format.abr} kbps)` : ''}`.trim(),
            abr: format.abr ?? null,
            format_note: format.format_note ?? '',
            url: format.url ?? '',
            dynamic: !Boolean(format.filesize)
          }))
      };
      res.json(mapped);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: (error as Error).message });
    }
  });

  router.get('/video/audio-download', async (req, res) => {
    try {
      const params = previewSchema.parse({
        source: req.query.source,
        format: req.query.format ?? 'mp3'
      });

      const preview = await streamAudioPreview({ source: params.source, targetFormat: params.format });
      const stats = await stat(preview.path);
      res.setHeader('Content-Type', resolvePreviewContentType(params.format));
      res.setHeader('Content-Length', `${stats.size}`);
      res.setHeader('Content-Disposition', `attachment; filename="preview.${params.format}"`);
      const stream = createReadStream(preview.path);
      stream.on('close', async () => {
        try {
          await import('node:fs/promises').then(({ unlink }) => unlink(preview.path));
        } catch {
          // ignore
        }
      });
      stream.pipe(res);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: (error as Error).message });
    }
  });

  return router;
}

function resolvePreviewContentType(format: 'mp3' | 'wav' | 'ogg'): string {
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
