import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { execa } from 'execa';
import type { ProcessingOptions } from '../jobs/jobTypes';
import { ensureDir } from '../utils/fsHelpers';

interface SeparationOptions {
  sourceFile: string;
  outputDir: string;
  pythonBin: string;
  ffmpegBin: string;
  options: ProcessingOptions;
  onProgress?: (progress: number) => void;
}

interface SeparationResult {
  vocalFile: string;
  karaokeFile: string;
}

export async function separateAudio(params: SeparationOptions): Promise<SeparationResult> {
  if (params.options.engine !== 'demucs') {
    throw new Error(`Only demucs engine is supported. Requested: ${params.options.engine}`);
  }

  const rawOutputDir = join(params.outputDir, 'raw');
  await ensureDir(rawOutputDir);
  await ensureDir(params.outputDir);

  await runDemucs(params.pythonBin, params.sourceFile, rawOutputDir, params.options.modelPreset);

  const trackDir = await resolveDemucsTrackDir(rawOutputDir, params.options.modelPreset);
  const { vocal, instrumental } = await resolveStems(trackDir);

  const targetVocal = join(params.outputDir, `vocals.${params.options.outputFormat}`);
  const targetKaraoke = join(params.outputDir, `karaoke.${params.options.outputFormat}`);

  await Promise.all([
    transcodeWithFfmpeg({
      ffmpegBin: params.ffmpegBin,
      source: vocal,
      target: targetVocal,
      format: params.options.outputFormat,
      trimSilence: params.options.trimSilence
    }),
    transcodeWithFfmpeg({
      ffmpegBin: params.ffmpegBin,
      source: instrumental,
      target: targetKaraoke,
      format: params.options.outputFormat,
      trimSilence: params.options.trimSilence
    })
  ]);

  params.onProgress?.(100);

  return {
    vocalFile: targetVocal,
    karaokeFile: targetKaraoke
  };
}

async function runDemucs(pythonBin: string, sourceFile: string, outputDir: string, modelPreset: string): Promise<void> {
  await execa(pythonBin, ['-m', 'demucs', '--two-stems', 'vocals', '-n', modelPreset, '--out', outputDir, sourceFile], {
    stdout: 'inherit',
    stderr: 'inherit'
  });
}

async function resolveDemucsTrackDir(rawOutputDir: string, modelPreset: string): Promise<string> {
  const modelDir = join(rawOutputDir, modelPreset);
  const entries = await readdir(modelDir, { withFileTypes: true });
  const firstDir = entries.find((entry) => entry.isDirectory());
  if (!firstDir) {
    throw new Error('Demucs output directory not found');
  }
  return join(modelDir, firstDir.name);
}

async function resolveStems(trackDir: string): Promise<{ vocal: string; instrumental: string }> {
  const entries = await readdir(trackDir);
  let vocal: string | undefined;
  let instrumental: string | undefined;

  for (const entry of entries) {
    const lower = entry.toLowerCase();
    if (!lower.endsWith('.wav')) {
      continue;
    }
    if (lower.includes('vocals') && !lower.includes('no_') && !lower.includes('instrumental')) {
      vocal = join(trackDir, entry);
    } else if (lower.includes('instrumental') || lower.includes('no_vocals')) {
      instrumental = join(trackDir, entry);
    }
  }

  if (!vocal || !instrumental) {
    throw new Error('Unable to locate Demucs stem files');
  }

  return { vocal, instrumental };
}

interface TranscodeOptions {
  ffmpegBin: string;
  source: string;
  target: string;
  format: ProcessingOptions['outputFormat'];
  trimSilence: boolean;
}

async function transcodeWithFfmpeg(options: TranscodeOptions): Promise<void> {
  const args = ['-y', '-i', options.source];

  if (options.trimSilence) {
    args.push('-af', 'silenceremove=start_periods=1:start_silence=0:start_threshold=-50dB:stop_periods=1:stop_threshold=-50dB');
  }

  switch (options.format) {
    case 'wav':
      args.push('-c:a', 'pcm_s16le');
      break;
    case 'flac':
      args.push('-c:a', 'flac');
      break;
    case 'mp3':
      args.push('-c:a', 'libmp3lame', '-qscale:a', '2');
      break;
    default:
      throw new Error(`Unsupported output format: ${options.format}`);
  }

  args.push(options.target);

  await execa(options.ffmpegBin, args, { stdout: 'inherit', stderr: 'inherit' });
}
