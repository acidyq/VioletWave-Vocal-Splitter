import { useState } from 'react';
import { UploadDropzone } from '../components/UploadDropzone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ProcessingOptionsPanel } from '../components/ProcessingOptions';
import { ResultsPanel } from '../components/ResultsPanel';
import { HowItWorksModal } from '../components/HowItWorksModal';
import { WaveformViewer } from '../components/WaveformViewer';
import { SegmentControlsPanel } from '../components/SegmentControlsPanel';
import { SegmentResultsPanel } from '../components/SegmentResultsPanel';
import { useSeparationWorkflow } from '../hooks/useSeparationWorkflow';
import { useSegmentExporter } from '../hooks/useSegmentExporter';
import { formatBytes } from '../utils/format';
import { UploadConfig } from '../utils/api';

const heroStats = [
  { label: 'Max Upload Size', value: formatBytes(UploadConfig.MAX_DESKTOP_SIZE_BYTES) },
  { label: 'Engine', value: 'Demucs v4 (Dockerized)' },
  { label: 'Output Quality', value: 'FLAC / WAV / MP3' }
];

const App = () => {
  const workflow = useSeparationWorkflow();
  const segmentWorkflow = useSegmentExporter();
  const [showModal, setShowModal] = useState(false);
  const [segmentUrl, setSegmentUrl] = useState('');

  const handleFileSelected = async (file: File) => {
    await workflow.beginUpload(file);
  };

  const handleStartProcessing = async () => {
    await workflow.startProcessing();
  };

  const handleSegmentSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!segmentUrl.trim() || segmentWorkflow.isLoadingInfo || segmentWorkflow.isLoadingAudio) {
      return;
    }
    await segmentWorkflow.loadVideo(segmentUrl.trim());
  };

  const handleSegmentReset = () => {
    setSegmentUrl('');
    segmentWorkflow.reset();
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(124,108,250,0.2),_rgba(5,5,7,1)_55%)] pb-20 text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-12 pt-16">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-accent">VioletWave Vocal Splitter</p>
            <h1 className="mt-2 text-5xl font-semibold leading-tight">
              Professional AI-powered vocal splitter
              <br /> for pristine audio separation
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-white/70">
              Upload any audio file or YouTube video to separate vocals from instrumentals with precision. Powered by advanced AI models
              including Demucs v4, delivering studio-quality stems for karaoke and remixing.
            </p>
            <div className="mt-6 flex gap-6 text-sm text-white/60">
              {heroStats.map((item) => (
                <div key={item.label}>
                  <p className="text-xs uppercase tracking-widest text-white/40">{item.label}</p>
                  <p className="mt-1 text-base font-semibold text-white/80">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="rounded-full border border-white/10 bg-white/10 px-5 py-2 text-sm font-medium text-white/80 hover:border-accent"
            >
              How it works
            </button>
            {workflow.job && (
              <button
                type="button"
                onClick={workflow.reset}
                className="rounded-full border border-danger/40 bg-danger/20 px-5 py-2 text-sm font-medium text-danger/90 hover:bg-danger/30"
              >
                Discard job
              </button>
            )}
          </div>
        </header>

        <main className="grid grid-cols-[2fr,1fr] gap-10">
          <section className="space-y-8">
            {!workflow.job && (
              <UploadDropzone onFileSelected={handleFileSelected} disabled={workflow.isUploading || workflow.isProcessing} />
            )}

            {workflow.job && (
              <ProcessingProgress
                job={workflow.job}
                uploadProgress={workflow.uploadProgress}
                isUploading={workflow.isUploading}
                isProcessing={workflow.isProcessing}
              />
            )}

            {workflow.job && workflow.hasResults && workflow.job && workflow.job.output && (
              <ResultsPanel job={workflow.job} options={workflow.options} />
            )}

            {workflow.error && (
              <p className="rounded-xl border border-danger/40 bg-danger/20 p-4 text-sm text-danger">
                {workflow.error}
              </p>
            )}
          </section>

          <aside className="space-y-8">
            <ProcessingOptionsPanel
              options={workflow.options}
              onChange={workflow.setOptions}
              onStart={handleStartProcessing}
              disabled={!workflow.job || workflow.isUploading}
              isProcessing={workflow.isProcessing || (workflow.job?.status === 'processing' || workflow.job?.status === 'queued')}
              isReady={workflow.isReadyToProcess}
            />
            <div className="rounded-2xl border border-white/5 bg-black/40 p-5 text-xs text-white/50">
              <h3 className="text-sm font-semibold text-white/80">Desktop only</h3>
              <p className="mt-2">
                This interface is tuned for large viewports and pointer input. Keep the tab active for optimal performance. Mobile and
                accessibility flows are intentionally omitted per spec.
              </p>
            </div>
          </aside>
        </main>

        <section className="space-y-8">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.4em] text-accent">Extract Segments</p>
                <h2 className="mt-2 text-3xl font-semibold">Game-ready audio slices</h2>
                <p className="mt-2 max-w-2xl text-sm text-white/60">
                  Paste a supported video URL to analyze its audio track, select the exact region you need, and export loop-safe assets in WAV,
                  OGG, and MP3 formats tuned for interactive experiences.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSegmentReset}
                className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs uppercase tracking-wide text-white/60 hover:border-accent"
              >
                Reset
              </button>
            </div>

            <form onSubmit={handleSegmentSubmit} className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[240px]">
                <label htmlFor="segment-url" className="block text-xs uppercase tracking-[0.3em] text-white/50">
                  Video URL
                </label>
                <input
                  id="segment-url"
                  type="url"
                  value={segmentUrl}
                  onChange={(event) => setSegmentUrl(event.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-accent"
                  disabled={segmentWorkflow.isLoadingInfo || segmentWorkflow.isLoadingAudio}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={!segmentUrl.trim() || segmentWorkflow.isLoadingInfo || segmentWorkflow.isLoadingAudio}
                className="rounded-lg bg-accent px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-accent/90 disabled:bg-white/10 disabled:text-white/40"
              >
                {segmentWorkflow.isLoadingInfo ? 'Analyzing…' : 'Analyze Audio'}
              </button>
            </form>

            {segmentWorkflow.error && (
              <div className="rounded-lg border border-danger/40 bg-danger/20 p-4 text-sm text-danger">
                {segmentWorkflow.error}
              </div>
            )}
          </div>

          {segmentWorkflow.videoInfo && (
            <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
              <div className="flex flex-wrap items-center gap-4">
                {segmentWorkflow.videoInfo.thumbnail && (
                  <img
                    src={segmentWorkflow.videoInfo.thumbnail}
                    alt={segmentWorkflow.videoInfo.title ?? 'Video thumbnail'}
                    className="h-20 w-20 rounded-lg object-cover"
                  />
                )}
                <div className="flex-1 min-w-[200px]">
                  <p className="text-sm font-semibold text-white/80 line-clamp-2">
                    {segmentWorkflow.videoInfo.title ?? 'Untitled video'}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-white/50">
                    {segmentWorkflow.videoInfo.uploader && <span>By {segmentWorkflow.videoInfo.uploader}</span>}
                    {segmentWorkflow.videoInfo.duration && (
                      <span>{(segmentWorkflow.videoInfo.duration / 60).toFixed(1)} min</span>
                    )}
                    {segmentWorkflow.waveformDurationMs && (
                      <span>
                        Waveform: {(segmentWorkflow.waveformDurationMs / 1000).toFixed(1)} s
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <WaveformViewer
            audioUrl={segmentWorkflow.audioObjectUrl}
            selection={segmentWorkflow.selection}
            loading={segmentWorkflow.isLoadingAudio}
            onReady={segmentWorkflow.markWaveformReady}
            onSelectionChange={segmentWorkflow.setSelection}
          />

          <SegmentControlsPanel
            options={segmentWorkflow.options}
            selection={segmentWorkflow.selection}
            disabled={!segmentWorkflow.waveformReady || segmentWorkflow.isLoadingAudio}
            isExporting={segmentWorkflow.isExporting}
            onChange={segmentWorkflow.setOptions}
            onExport={segmentWorkflow.exportSegment}
          />

          <SegmentResultsPanel manifest={segmentWorkflow.manifest} isExporting={segmentWorkflow.isExporting} />
        </section>
      </div>

      <HowItWorksModal open={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
};

export default App;
