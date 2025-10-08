import { execa } from 'execa';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import YTDlpWrap from 'yt-dlp-wrap';
import { ensureDir } from '../utils/fsHelpers';
import { config } from '../config';

const ytDlpWrap = new YTDlpWrap(config.ytDlpBinary);

export async function fetchVideoInfo(url: string): Promise<YtDlpInfo> {
  const info = await ytDlpWrap.getVideoInfo(url);
  return info as YtDlpInfo;
}

export async function resolveBestAudioFormat(info: YtDlpInfo): Promise<YtDlpFormat | undefined> {
  const audioFormats = (info.formats ?? []).filter((format) => !format.vcodec || format.vcodec === 'none');
  audioFormats.sort((a, b) => {
    const aBitrate = a.abr ?? 0;
    const bBitrate = b.abr ?? 0;
    return bBitrate - aBitrate;
  });
  return audioFormats[0];
}

export interface AudioPreviewOptions {
  source: string;
  targetFormat: 'mp3' | 'wav' | 'ogg';
  directUrl?: string;
}

export async function streamAudioPreview(options: AudioPreviewOptions): Promise<{ path: string; filename: string }> {
  const info = await fetchVideoInfo(options.source);
  const format = await resolveBestAudioFormat(info);
  const sourceUrl = options.directUrl ?? format?.url;
  if (!sourceUrl) {
    throw new Error('Unable to resolve audio stream for preview');
  }

  const tempDir = join(tmpdir(), 'violetwave-previews');
  await ensureDir(tempDir);
  const previewFilename = `${randomUUID()}.${options.targetFormat}`;
  const previewPath = join(tempDir, previewFilename);

  const ffmpegArgs = ['-y', '-i', sourceUrl, '-vn'];
  switch (options.targetFormat) {
    case 'mp3':
      ffmpegArgs.push('-c:a', 'libmp3lame', '-qscale:a', '4');
      break;
    case 'wav':
      ffmpegArgs.push('-c:a', 'pcm_s16le');
      break;
    case 'ogg':
      ffmpegArgs.push('-c:a', 'libvorbis', '-q:a', '4');
      break;
    default:
      throw new Error(`Unsupported preview format: ${options.targetFormat}`);
  }
  ffmpegArgs.push(previewPath);

  await execa(config.ffmpegBin, ffmpegArgs, { stdout: 'inherit', stderr: 'inherit' });
  return { path: previewPath, filename: previewFilename };
}

export type YtDlpInfo = {
  id: string;
  title: string | null;
  thumbnail: string | null;
  duration: number | null;
  uploader: string | null;
  view_count: number | null;
  upload_date: string | null;
  original_url?: string;
  formats: YtDlpFormat[];
};

export type YtDlpFormat = {
  format_id: string;
  format_note: string;
  ext: string;
  filesize?: number;
  quality?: number;
  vcodec?: string;
  acodec?: string;
  fps?: number;
  url?: string;
  abr?: number;
  tbr?: number;
};

