import { JobRecord } from '../types/api';
import { formatBytes, formatDuration, formatStatus } from '../utils/format';

interface Props {
  job?: JobRecord;
  uploadProgress: number;
  isUploading: boolean;
  isProcessing: boolean;
}

export function ProcessingProgress({ job, uploadProgress, isUploading, isProcessing }: Props) {
  if (!job) {
    return null;
  }

  const uploadPercent = Math.round((uploadProgress || job.progress || 0) * 100);

  return (
    <div className="rounded-2xl border border-white/5 bg-panel/80 p-6 backdrop-blur">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-white/50">Status</p>
          <p className="text-lg font-semibold tracking-wide">{formatStatus(job.status)}</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-white/50">Source</p>
          <p className="text-sm font-medium">{job.metadata.filename}</p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-4 gap-4 text-sm text-white/70">
        <div>
          <dt className="text-white/40">Format</dt>
          <dd className="font-medium">{job.metadata.mimeType || 'Unknown'}</dd>
        </div>
        <div>
          <dt className="text-white/40">Size</dt>
          <dd className="font-medium">{formatBytes(job.metadata.expectedBytes)}</dd>
        </div>
        <div>
          <dt className="text-white/40">Duration</dt>
          <dd className="font-medium">{formatDuration(job.metadata.durationSeconds)}</dd>
        </div>
        <div>
          <dt className="text-white/40">Chunks Uploaded</dt>
          <dd className="font-medium">{job.chunkCount}</dd>
        </div>
      </dl>

      {(isUploading || job.status === 'uploading') && (
        <div className="mt-6">
          <div className="flex justify-between text-xs uppercase tracking-wider text-white/50">
            <span>Uploading</span>
            <span>{uploadPercent}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${uploadPercent}%` }}
            />
          </div>
        </div>
      )}

      {(isProcessing || job.status === 'processing' || job.status === 'queued') && (
        <div className="mt-6">
          <div className="flex justify-between text-xs uppercase tracking-wider text-white/50">
            <span>{job.status === 'queued' ? 'Queued' : 'Separating'}</span>
            <span className="italic text-white/40">High-performance Demucs engine</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="relative h-full w-full overflow-hidden rounded-full">
              <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-accent/30 via-accent/70 to-accent/30" />
            </div>
          </div>
        </div>
      )}

      {job.status === 'failed' && job.error && (
        <p className="mt-4 rounded-lg bg-danger/20 p-4 text-sm text-danger">
          {job.error}
        </p>
      )}
    </div>
  );
}
