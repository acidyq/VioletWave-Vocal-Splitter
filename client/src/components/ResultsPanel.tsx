import { JobRecord, ProcessingOptions } from '../types/api';
import { formatBytes, formatDuration } from '../utils/format';
import { getDownloadUrl } from '../utils/api';

interface Props {
  job: JobRecord;
  options: ProcessingOptions;
}

export function ResultsPanel({ job, options }: Props) {
  if (!job.output) {
    return null;
  }
  const vocalPreviewUrl = `${getDownloadUrl(job.id, 'vocals')}?mode=inline`;
  const vocalDownloadUrl = getDownloadUrl(job.id, 'vocals');
  const karaokePreviewUrl = `${getDownloadUrl(job.id, 'karaoke')}?mode=inline`;
  const karaokeDownloadUrl = getDownloadUrl(job.id, 'karaoke');

  return (
    <div className="rounded-2xl border border-accent/40 bg-panel/80 p-6 shadow-floating">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-accent">Processed</p>
          <h2 className="text-2xl font-semibold">Stems Ready</h2>
        </div>
        <span className="rounded-full bg-success/20 px-4 py-1 text-sm text-success">Success</span>
      </header>

      <div className="mt-6 grid grid-cols-2 gap-6">
        <div className="rounded-xl border border-white/10 bg-black/30 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Karaoke Mix</h3>
            <a
              href={karaokeDownloadUrl}
              className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-wide text-white/80 hover:border-accent"
            >
              Download
            </a>
          </div>
          <p className="mt-1 text-xs text-white/50">
            {job.output.format.toUpperCase()} · {formatBytes(job.output.karaokeSize)}
          </p>
          <audio controls preload="metadata" src={karaokePreviewUrl} className="mt-4 w-full" />
        </div>

        <div className="rounded-xl border border-white/10 bg-black/30 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Vocal Stem</h3>
            <a
              href={vocalDownloadUrl}
              className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-wide text-white/80 hover:border-accent"
            >
              Download
            </a>
          </div>
          <p className="mt-1 text-xs text-white/50">
            {job.output.format.toUpperCase()} · {formatBytes(job.output.vocalSize)}
          </p>
          <audio controls preload="metadata" src={vocalPreviewUrl} className="mt-4 w-full" />
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-4 gap-4 text-xs uppercase tracking-widest text-white/50">
        <div>
          <dt>Source</dt>
          <dd className="mt-1 text-sm normal-case text-white/80">{job.metadata.filename}</dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd className="mt-1 text-sm normal-case text-white/80">{formatDuration(job.metadata.durationSeconds)}</dd>
        </div>
        <div>
          <dt>Engine</dt>
          <dd className="mt-1 text-sm normal-case text-white/80">{options.engine.toUpperCase()}</dd>
        </div>
        <div>
          <dt>Preset</dt>
          <dd className="mt-1 text-sm normal-case text-white/80">{options.modelPreset}</dd>
        </div>
      </dl>

      {options.trimSilence && (
        <p className="mt-4 rounded-xl border border-accent/30 bg-accent/10 p-4 text-xs text-accent">
          Silence trimming applied to both stems for faster cue alignment.
        </p>
      )}
    </div>
  );
}
