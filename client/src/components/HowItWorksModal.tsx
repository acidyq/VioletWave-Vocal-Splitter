import clsx from 'clsx';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function HowItWorksModal({ open, onClose }: Props) {
  return (
    <div
      className={clsx(
        'fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur',
        !open && 'pointer-events-none opacity-0'
      )}
      role="dialog"
      aria-hidden={!open}
    >
      <div className="relative w-[720px] max-w-[90vw] rounded-3xl border border-white/10 bg-panel/95 p-10 text-white shadow-floating">
        <button
          onClick={onClose}
          className="absolute right-6 top-6 rounded-full border border-white/10 bg-black/40 p-2 text-white/60 hover:text-white"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6 6l12 12M6 18L18 6" />
          </svg>
        </button>
        <h2 className="text-2xl font-semibold">How It Works</h2>
        <p className="mt-2 text-sm text-white/70">
          Drop in full-length mixes and our containerized Demucs pipeline will spawn an isolated worker to process them.
          All audio is streamed directly to volatile storage, separated, exported, and purged after delivery.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <h3 className="text-lg font-semibold">Data Privacy</h3>
            <ul className="mt-3 space-y-2 text-white/70">
              <li>• Files never leave your controlled hosting environment.</li>
              <li>• Jobs auto-expire after one hour or immediately when discarded.</li>
              <li>• No accounts, no telemetry, no storage beyond active processing.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <h3 className="text-lg font-semibold">Power Workflow</h3>
            <ul className="mt-3 space-y-2 text-white/70">
              <li>• Chunked uploads tuned for multi-gigabyte audio and lossless workflows.</li>
              <li>• Demucs v4 by default with FLAC exports for mastering-grade assets.</li>
              <li>• Extendable design ready for 4-stem expansions or alternate models.</li>
            </ul>
          </div>
        </div>
        <p className="mt-6 text-xs text-white/40">
          Tip: Keep this tab focused in desktop browsers for the fastest streaming writes. Closing the tab cancels in-flight jobs.
        </p>
      </div>
    </div>
  );
}
