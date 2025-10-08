import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { execa } from 'execa';
import { ensureDir } from '../utils/fsHelpers';
import { config } from '../config';

export interface SegmentRequest {
  url: string;
  startMs: number;
  endMs: number;
  sampleRate: 44100 | 48000;
  channels: 1 | 2;
  normalize: boolean;
  fades: boolean;
  zeroCross: boolean;
}

export interface SegmentFile {
  format: 'wav' | 'mp3' | 'ogg';
  path: string;
  filename: string;
  sizeBytes: number;
}

export interface SegmentManifest {
  id: string;
  sourceUrl: string;
  durationMs: number;
  createdAt: string;
  parameters: Omit<SegmentRequest, 'url'>;
  files: SegmentFile[];
}

export async function renderSegment(request: SegmentRequest): Promise<SegmentManifest> {
  if (request.endMs <= request.startMs) {
    throw new Error('Segment end must be greater than start');
  }
  const id = randomUUID();
  const segmentDir = join(config.dataRoot, 'segments', id);
  await ensureDir(segmentDir);

  const durationSeconds = (request.endMs - request.startMs) / 1000;

  const formats: SegmentFile['format'][] = ['wav', 'mp3', 'ogg'];
  const rendered: SegmentFile[] = [];

  for (const format of formats) {
    const filename = `${id}.${format}`;
    const targetPath = join(segmentDir, filename);
    const args = buildFfmpegArgs({
      ...request,
      durationSeconds,
      format,
      targetPath
    });
    await execa(config.ffmpegBin, args, { stdout: 'inherit', stderr: 'inherit' });
    const fileStats = await stat(targetPath);
    rendered.push({
      format,
      path: targetPath,
      filename,
      sizeBytes: fileStats.size
    });
  }

  return {
    id,
    sourceUrl: request.url,
    durationMs: request.endMs - request.startMs,
    createdAt: new Date().toISOString(),
    parameters: {
      startMs: request.startMs,
      endMs: request.endMs,
      sampleRate: request.sampleRate,
      channels: request.channels,
      normalize: request.normalize,
      fades: request.fades,
      zeroCross: request.zeroCross
    },
    files: rendered
  };
}

interface BuildArgsInput extends SegmentRequest {
  durationSeconds: number;
  format: SegmentFile['format'];
  targetPath: string;
}

function buildFfmpegArgs(input: BuildArgsInput): string[] {
  const args = [
    '-y',
    '-ss',
    (input.startMs / 1000).toFixed(3),
    '-i',
    input.url,
    '-t',
    input.durationSeconds.toFixed(3),
    '-ar',
    String(input.sampleRate),
    '-ac',
    String(input.channels)
  ];

  const filters: string[] = [];

  if (input.normalize) {
    filters.push('loudnorm=I=-16:LRA=11:TP=-1');
  }

  if (input.fades) {
    const fadeDuration = Math.min(input.durationSeconds / 4, 0.005);
    filters.push(`afade=t=in:st=0:d=${fadeDuration}`, `afade=t=out:st=${Math.max(input.durationSeconds - fadeDuration, 0)}:d=${fadeDuration}`);
  }

  if (input.zeroCross) {
    filters.push('aresample=async=1:first_pts=0');
  }

  if (filters.length > 0) {
    args.push('-af', filters.join(','));
  }

  switch (input.format) {
    case 'wav':
      args.push('-c:a', 'pcm_s16le');
      break;
    case 'mp3':
      args.push('-c:a', 'libmp3lame', '-b:a', '192k');
      break;
    case 'ogg':
      args.push('-c:a', 'libvorbis', '-q:a', '6');
      break;
    default:
      throw new Error(`Unsupported format: ${input.format}`);
  }

  args.push(input.targetPath);
  return args;
}

export function segmentFileStream(path: string) {
  return createReadStream(path);
}
