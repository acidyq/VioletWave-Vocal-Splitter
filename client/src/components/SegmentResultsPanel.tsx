import type { SegmentManifest, SegmentManifestFile } from './types';

interface SegmentResultsPanelProps {
  manifest?: SegmentManifest;
  isExporting: boolean;
}

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${units[i]}`;
};

const formatDurationMs = (durationMs: number) => {
  const totalSeconds = durationMs / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = (totalSeconds % 60).toFixed(2).padStart(5, '0');
  return `${minutes}:${seconds}`;
};

const formatVariantLabel = (file: SegmentManifestFile) => {
  switch (file.format) {
    case 'wav':
      return 'WAV · 16-bit PCM';
    case 'ogg':
      return 'OGG · Vorbis';
    case 'mp3':
      return 'MP3 · 192 kbps';
    default:
      return String(file.format).toUpperCase();
  }
};

export function SegmentResultsPanel({ manifest, isExporting }: SegmentResultsPanelProps) {
  if (isExporting) {
    return (
      <div className="rounded-2xl border border-white/10 bg-black/40 p-6 text-sm text-white/70">
        Rendering segment… this may take a moment depending on audio length.
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-black/30 p-6 text-sm text-white/60">
        Export a segment to generate downloadable game-ready assets.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/60">
        <span>
          Export ID: <span className="font-mono text-white/80">{manifest.id}</span>
        </span>
        <span>
          Duration: <span className="text-white/80">{formatDurationMs(manifest.durationMs)}</span>
        </span>
      </div>

      <div className="space-y-3">
        {manifest.files.map((file) => (
          <div key={file.href} className="rounded-xl border border-white/10 bg-black/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white/90">{formatVariantLabel(file)}</p>
                <p className="text-xs text-white/50">{formatBytes(file.sizeBytes)}</p>
              </div>
              <div className="flex gap-2">
                <audio controls preload="metadata" src={`${file.previewHref}`} className="h-8 w-44" />
                <a
                  href={file.href}
                  className="rounded-full border border-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white/80 transition-colors hover:border-accent"
                >
                  Download
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
