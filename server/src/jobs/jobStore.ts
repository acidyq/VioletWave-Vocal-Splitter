import { createWriteStream, createReadStream, existsSync } from 'node:fs';
import { unlink, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { nanoid } from 'nanoid';
import type { JobMetadata, JobRecord, JobStatus } from './jobTypes';
import { ensureDir, writeJson, readJson } from '../utils/fsHelpers';
import { config } from '../config';

const JOBS_ROOT = join(config.dataRoot, 'jobs');
const JOB_JSON = 'job.json';
const SOURCE_FILENAME = 'source.raw';
const OUTPUT_DIRNAME = 'output';
const CHUNKS_DIRNAME = 'chunks';

export const jobPaths = {
  jobsRoot: JOBS_ROOT,
  jobDir: (id: string) => join(JOBS_ROOT, id),
  jobJson: (id: string) => join(JOBS_ROOT, id, JOB_JSON),
  chunkDir: (id: string) => join(JOBS_ROOT, id, CHUNKS_DIRNAME),
  chunkFile: (id: string, index: number) =>
    join(JOBS_ROOT, id, CHUNKS_DIRNAME, `chunk-${String(index).padStart(6, '0')}.part`),
  sourceFile: (id: string) => join(JOBS_ROOT, id, SOURCE_FILENAME),
  outputDir: (id: string) => join(JOBS_ROOT, id, OUTPUT_DIRNAME),
  mediaFile: (id: string, filename: string) => join(JOBS_ROOT, id, OUTPUT_DIRNAME, filename)
};

export class JobStore {
  async init(): Promise<void> {
    await ensureDir(JOBS_ROOT);
  }

  async createJob(metadata: JobMetadata): Promise<JobRecord> {
    const now = Date.now();
    const job: JobRecord = {
      id: nanoid(12),
      status: 'created',
      createdAt: now,
      updatedAt: now,
      metadata,
      bytesReceived: 0,
      chunkCount: 0
    };

    await ensureDir(jobPaths.jobDir(job.id));
    await this.persist(job);
    return job;
  }

  async getJob(id: string): Promise<JobRecord | undefined> {
    return readJson<JobRecord>(jobPaths.jobJson(id));
  }

  async assertJob(id: string): Promise<JobRecord> {
    const job = await this.getJob(id);
    if (!job) {
      throw new Error(`Job ${id} not found`);
    }
    return job;
  }

  async updateJob(id: string, mutation: Partial<JobRecord>): Promise<JobRecord> {
    const job = await this.assertJob(id);
    const updated: JobRecord = {
      ...job,
      ...mutation,
      metadata: mutation.metadata ? { ...job.metadata, ...mutation.metadata } : job.metadata,
      updatedAt: Date.now()
    };
    await this.persist(updated);
    return updated;
  }

  async deleteJob(id: string): Promise<void> {
    await rm(jobPaths.jobDir(id), { recursive: true, force: true });
  }

  async setStatus(id: string, status: JobStatus, extra: Partial<JobRecord> = {}): Promise<JobRecord> {
    return this.updateJob(id, { ...extra, status });
  }

  async registerChunk(
    id: string,
    index: number,
    chunkBytes: number,
    chunkStream: NodeJS.ReadableStream
  ): Promise<JobRecord> {
    const job = await this.assertJob(id);
    if (job.status === 'created') {
      await this.setStatus(id, 'uploading');
    }
    const chunkPath = jobPaths.chunkFile(id, index);
    await ensureDir(jobPaths.chunkDir(id));
    await new Promise<void>((resolvePromise, reject) => {
      const out = createWriteStream(chunkPath, { flags: 'w' });
      chunkStream.pipe(out);
      chunkStream.on('error', reject);
      out.on('finish', () => resolvePromise());
      out.on('error', reject);
    });
    const updated = await this.updateJob(id, {
      bytesReceived: job.bytesReceived + chunkBytes,
      chunkCount: Math.max(job.chunkCount, index + 1)
    });
    return updated;
  }

  async finalizeUpload(id: string): Promise<JobRecord> {
    const job = await this.assertJob(id);
    const totalChunks = job.chunkCount;
    if (totalChunks === 0) {
      throw new Error('No chunks uploaded');
    }
    const sourcePath = jobPaths.sourceFile(id);
    await ensureDir(jobPaths.jobDir(id));

    const tempPath = `${sourcePath}.tmp`;
    const out = createWriteStream(tempPath, { flags: 'w' });

    for (let index = 0; index < totalChunks; index += 1) {
      const chunkPath = jobPaths.chunkFile(id, index);
      await new Promise<void>((resolvePromise, reject) => {
        const chunkStream = createReadStreamSafe(chunkPath);
        chunkStream.on('error', reject);
        chunkStream.on('end', resolvePromise);
        chunkStream.pipe(out, { end: false });
      });
      await unlink(chunkPath).catch(() => undefined);
    }

    await new Promise<void>((resolvePromise) => out.end(resolvePromise));
    await rename(tempPath, sourcePath);

    return this.setStatus(id, 'uploaded');
  }

  async listJobs(): Promise<JobRecord[]> {
    try {
      const entries = await readdir(JOBS_ROOT);
      const jobs: JobRecord[] = [];
      for (const entry of entries) {
        const job = await this.getJob(entry);
        if (job) {
          jobs.push(job);
        }
      }
      return jobs;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  async cleanupExpired(now = Date.now()): Promise<void> {
    const jobs = await this.listJobs();
    for (const job of jobs) {
      const ageMs = now - job.updatedAt;
      if (job.status === 'completed') {
        if (ageMs > config.keepCompletedJobsMinutes * 60 * 1000) {
          await this.deleteJob(job.id);
        }
      } else if (job.status === 'failed') {
        if (ageMs > config.keepFailedJobsSeconds * 1000) {
          await this.deleteJob(job.id);
        }
      }
    }
  }

  private async persist(job: JobRecord): Promise<void> {
    await writeJson(jobPaths.jobJson(job.id), job);
  }
}

function createReadStreamSafe(path: string) {
  if (!existsSync(path)) {
    throw new Error(`Chunk ${path} missing`);
  }
  return createReadStream(path);
}
