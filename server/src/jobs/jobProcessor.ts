import { join, basename } from 'node:path';
import { stat } from 'node:fs/promises';
import pLimit from 'p-limit';
import type { JobRecord, ProcessingOptions, JobOutput } from './jobTypes';
import { JobStore, jobPaths } from './jobStore';
import { config } from '../config';
import { separateAudio } from '../services/demucsRunner';

export class JobProcessor {
  private readonly store: JobStore;

  private readonly limit = pLimit(config.maxConcurrentJobs);

  constructor(store: JobStore) {
    this.store = store;
  }

  async enqueue(jobId: string, options: ProcessingOptions): Promise<void> {
    await this.store.updateJob(jobId, { options, status: 'queued', progress: 0, error: undefined });
    void this.limit(() => this.runJob(jobId));
  }

  private async runJob(jobId: string): Promise<void> {
    const job = await this.store.assertJob(jobId);
    if (!job.options) {
      await this.store.setStatus(jobId, 'failed', { error: 'Missing processing options' });
      return;
    }

    await this.store.setStatus(jobId, 'processing', { progress: 0 });

    try {
      const sourceFile = jobPaths.sourceFile(jobId);
      const outputDir = jobPaths.outputDir(jobId);

      const runResult = await separateAudio({
        sourceFile,
        outputDir,
        pythonBin: config.pythonBin,
        ffmpegBin: config.ffmpegBin,
        options: job.options,
        onProgress: (progress) => {
          void this.store.updateJob(jobId, { progress });
        }
      });

      const [karaokeStat, vocalStat] = await Promise.all([stat(runResult.karaokeFile), stat(runResult.vocalFile)]);

      const output: JobOutput = {
        format: job.options.outputFormat,
        karaokeSize: karaokeStat.size,
        vocalSize: vocalStat.size,
        karaokeFilename: basename(runResult.karaokeFile),
        vocalFilename: basename(runResult.vocalFile)
      };

      await this.store.setStatus(jobId, 'completed', { output, progress: 100 });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.store.setStatus(jobId, 'failed', { error: message, progress: undefined });
    }
  }
}

