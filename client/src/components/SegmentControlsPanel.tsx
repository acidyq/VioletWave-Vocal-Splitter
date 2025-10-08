import type { SegmentOptionsState, SegmentSelection } from './types';
import clsx from 'clsx';

interface SegmentControlsPanelProps {
  options: SegmentOptionsState;
  selection?: SegmentSelection;
  disabled?: boolean;
  isExporting: boolean;
  onChange: (options: Partial<SegmentOptionsState>) => void;
  onExport: () => void;
}

const SAMPLE_RATE_OPTIONS = [44100, 48000] as const;
const CHANNEL_OPTIONS = [
  { value: 1 as const, label: 'Mono' },
  { value: 2 as const, label: 'Stereo' }
];

export function SegmentControlsPanel({ options, selection, disabled, isExporting, onChange, onExport }: SegmentControlsPanelProps) {
  const selectionDuration = selection ? Math.max(selection.endMs - selection.startMs, 0) : null;

  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-6 space-y-6">
      <div className="flex flex-wrap gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="sample-rate" className="text-xs uppercase tracking-[0.3em] text-white/50">
            Sample Rate
          </label>
          <select
            id="sample-rate"
            value={options.sampleRate}
            onChange={(event) => onChange({ sampleRate: Number(event.target.value) as SegmentOptionsState['sampleRate'] })}
            disabled={disabled}
            className="rounded-lg border border-white/10 bg-black/50 px-4 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent"
          >
            {SAMPLE_RATE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option.toLocaleString()} Hz
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-[0.3em] text-white/50">Channels</span>
          <div className="flex gap-2">
            {CHANNEL_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange({ channels: option.value })}
                disabled={disabled}
                className={clsx(
                  'rounded-lg border px-4 py-2 text-sm transition-colors',
                  options.channels === option.value
                    ? 'border-accent bg-accent/20 text-white'
                    : 'border-white/10 bg-black/50 text-white/60 hover:border-white/30'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            key: 'normalize' as const,
            label: 'Normalize to -1 dBTP',
            description: 'Ensures consistent loudness for game audio pipelines.'
          },
          {
            key: 'fades' as const,
            label: 'Apply 5 ms fades',
            description: 'Avoids audible clicks when looping or triggering assets.'
          },
          {
            key: 'zeroCross' as const,
            label: 'Zero-cross alignment',
            description: 'Snaps edges to zero to reduce pops at segment boundaries.'
          }
        ].map((toggle) => (
          <label key={toggle.key} className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-black/30 p-4 text-sm text-white/70">
            <input
              type="checkbox"
              checked={options[toggle.key]}
              onChange={(event) => onChange({ [toggle.key]: event.target.checked } as Partial<SegmentOptionsState>)}
              disabled={disabled}
              className="mt-1 h-4 w-4 rounded border-white/20 bg-black/60 text-accent focus:ring-accent"
            />
            <span>
              <span className="font-medium text-white/80 block">{toggle.label}</span>
              <span className="text-xs text-white/50">{toggle.description}</span>
            </span>
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-white/60">
          <span className="uppercase tracking-[0.3em] text-white/40">Segment Length</span>
          <div className="mt-1 text-sm font-semibold text-white/80">
            {selectionDuration !== null ? `${(selectionDuration / 1000).toFixed(2)} s` : '---'}
          </div>
        </div>
        <button
          type="button"
          onClick={onExport}
          disabled={disabled || isExporting}
          className={clsx(
            'rounded-full px-5 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-black',
            isExporting ? 'bg-white/20 text-white/70' : 'bg-accent text-black hover:bg-accent/90 disabled:bg-white/10 disabled:text-white/40'
          )}
        >
          {isExporting ? 'Exporting…' : 'Export Segment'}
        </button>
      </div>
    </div>
  );
}
