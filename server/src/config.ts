import { resolve } from 'node:path';

const env = process.env;

export const config = {
  port: Number(env.PORT ?? 5050),
  host: env.HOST ?? '0.0.0.0',
  dataRoot: resolve(env.DATA_ROOT ?? 'var/data'),
  pythonBin: env.PYTHON_BIN ?? 'python3',
  ffmpegBin: env.FFMPEG_BIN ?? 'ffmpeg',
  maxConcurrentJobs: Number(env.MAX_CONCURRENT_JOBS ?? 1),
  ytDlpBinary: env.YTDLP_BIN, // optional override
  keepFailedJobsSeconds: Number(env.JOB_TTL_FAILED_SECONDS ?? 12 * 60 * 60),
  keepCompletedJobsMinutes: Number(env.JOB_TTL_MINUTES ?? 60)
};

