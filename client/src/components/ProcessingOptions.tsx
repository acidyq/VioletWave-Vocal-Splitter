import { ChangeEvent } from 'react';
import clsx from 'clsx';
import { ProcessingOptions } from '../types/api';

interface Props {
  options: ProcessingOptions;
  onChange: (options: Partial<ProcessingOptions>) => void;
  onStart: () => void;
  disabled: boolean;
  isProcessing: boolean;
  isReady: boolean;
}

const ENGINE_PRESETS: Array<{ key: ProcessingOptions['engine']; label: string; description: string; disabled?: boolean }> = [
  { key: 'demucs', label: 'Demucs v4', description: 'Studio-grade 2-stem separation with cross fading' },
  { key: 'mdx', label: 'MDX-Net', description: 'High clarity alt model (coming soon)', disabled: true },
  { key: 'spleeter', label: 'Spleeter', description: 'Fast baseline model (coming soon)', disabled: true }
];

const MODEL_PRESETS: Record<string, string> = {
  htdemucs: 'Hybrid Transformer Demucs (balanced)',
  htdemucs_ft: 'Hybrid Transformer Demucs (fine-tuned)',
  htdemucs_6s: 'Hybrid Transformer Demucs (6 stems ready)'
};

const OUTPUT_FORMATS: Array<{ value: ProcessingOptions['outputFormat']; label: string; badge?: string }> = [
  { value: 'flac', label: 'FLAC Lossless', badge: 'Recommended' },
  { value: 'wav', label: 'WAV PCM' },
  { value: 'mp3', label: 'MP3 LAME' }
];

export function ProcessingOptionsPanel({ options, onChange, onStart, disabled, isProcessing, isReady }: Props) {
  const handleEngineChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value as ProcessingOptions['engine'];
    onChange({ engine: value });
  };

  const handleModelChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onChange({ modelPreset: event.target.value });
  };

  const handleFormatChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({ outputFormat: event.target.value as ProcessingOptions['outputFormat'] });
  };

  const handleTrimToggle = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({ trimSilence: event.target.checked });
  };

  return (
    <div className="rounded-2xl border border-white/5 bg-panel/70 p-6 backdrop-blur">
      <h2 className="text-lg font-semibold tracking-wide">Render Settings</h2>
      <p className="mt-1 text-sm text-white/60">Fine-tune how the stems are generated. Heavy jobs are queued sequentially.</p>

      <section className="mt-6 space-y-4">
        <h3 className="text-xs uppercase tracking-wider text-white/40">Separation Engine</h3>
        <div className="grid grid-cols-3 gap-3">
          {ENGINE_PRESETS.map((preset) => (
            <label
              key={preset.key}
              className={clsx(
                'flex cursor-pointer flex-col gap-1 rounded-xl border p-4 transition-colors',
                options.engine === preset.key ? 'border-accent bg-accent/20' : 'border-white/10 hover:border-white/30',
                preset.disabled && 'cursor-not-allowed opacity-50'
              )}
            >
              <div className="flex items-center justify-between text-sm font-medium">
                <span>{preset.label}</span>
                {preset.disabled && <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">Soon</span>}
              </div>
              <p className="text-xs text-white/50">{preset.description}</p>
              <input
                type="radio"
                name="engine"
                value={preset.key}
                checked={options.engine === preset.key}
                onChange={handleEngineChange}
                disabled={preset.disabled || disabled}
                className="hidden"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h3 className="text-xs uppercase tracking-wider text-white/40">Demucs Preset</h3>
        <select
          className="mt-2 w-full rounded-xl border border-white/10 bg-panel px-4 py-3 text-sm focus:border-accent focus:outline-none"
          value={options.modelPreset}
          onChange={handleModelChange}
          disabled={disabled}
        >
          {Object.entries(MODEL_PRESETS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </section>

      <section className="mt-6">
        <h3 className="text-xs uppercase tracking-wider text-white/40">Output Format</h3>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {OUTPUT_FORMATS.map((item) => (
            <label
              key={item.value}
              className={clsx(
                'flex cursor-pointer flex-col gap-1 rounded-xl border p-4 text-sm transition-colors',
                options.outputFormat === item.value
                  ? 'border-accent bg-accent/20'
                  : 'border-white/10 hover:border-white/30'
              )}
            >
              <span className="font-medium">{item.label}</span>
              {item.badge && <span className="text-xs text-accent">{item.badge}</span>}
              <input
                type="radio"
                name="output-format"
                value={item.value}
                checked={options.outputFormat === item.value}
                onChange={handleFormatChange}
                disabled={disabled}
                className="hidden"
              />
            </label>
          ))}
        </div>
      </section>

      <section className="mt-6 flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-4 py-3">
        <div>
          <p className="text-sm font-medium">Trim silence in exports</p>
          <p className="text-xs text-white/50">Removes leading and trailing silence for tighter sync</p>
        </div>
        <label className="inline-flex cursor-pointer items-center">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={options.trimSilence}
            onChange={handleTrimToggle}
            disabled={disabled}
          />
          <span className="h-6 w-11 rounded-full bg-white/20 transition peer-checked:bg-accent"></span>
          <span className="-ml-8 h-6 w-6 translate-x-0 rounded-full bg-white transition peer-checked:translate-x-5" />
        </label>
      </section>

      <button
        type="button"
        onClick={onStart}
        disabled={disabled || !isReady}
        className={clsx(
          'mt-8 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold uppercase tracking-wide transition',
          disabled || !isReady
            ? 'cursor-not-allowed bg-white/10 text-white/40'
            : 'bg-accent text-white hover:bg-accent/80',
          isProcessing && 'animate-pulse'
        )}
      >
        {isProcessing ? 'Processing…' : 'Separate Stems'}
      </button>
    </div>
  );
}
