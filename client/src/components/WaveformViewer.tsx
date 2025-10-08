import { useEffect, useMemo, useRef } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin, { type Region } from 'wavesurfer.js/plugins/regions';
import type { SegmentSelection } from './types';

interface WaveformViewerProps {
  audioUrl?: string;
  selection?: SegmentSelection;
  loading?: boolean;
  onReady: (durationMs: number) => void;
  onSelectionChange: (selection: SegmentSelection) => void;
}

const formatTimestamp = (milliseconds: number): string => {
  const totalSeconds = milliseconds / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const ms = Math.floor((totalSeconds - Math.floor(totalSeconds)) * 1000);
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
};

export function WaveformViewer({ audioUrl, selection, onReady, onSelectionChange, loading = false }: WaveformViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const regionPluginRef = useRef<ReturnType<typeof RegionsPlugin.create> | null>(null);
  const activeRegionRef = useRef<Region | null>(null);

  const currentSelection = useMemo(() => selection, [selection]);

  useEffect(() => {
    if (!audioUrl || !containerRef.current) {
      return () => {};
    }

    const plugin = RegionsPlugin.create({
      dragSelection: {
        slop: 5
      }
    });
    const waveSurfer = WaveSurfer.create({
      container: containerRef.current,
      waveColor: 'rgba(255,255,255,0.25)',
      progressColor: 'rgba(143,115,255,0.65)',
      cursorColor: '#AE9BFF',
      height: 120,
      barWidth: 2,
      barGap: 1,
      normalize: true,
      responsive: true,
      plugins: [plugin],
      url: audioUrl
    });

    wavesurferRef.current = waveSurfer;
    regionPluginRef.current = plugin;

    const handleReady = () => {
      const durationMs = waveSurfer.getDuration() * 1000;
      onReady(durationMs);

      const startSeconds = currentSelection ? currentSelection.startMs / 1000 : 0;
      const endSeconds = currentSelection ? currentSelection.endMs / 1000 : waveSurfer.getDuration();
      activeRegionRef.current = plugin.addRegion({
        id: 'segment-selection',
        start: startSeconds,
        end: Math.max(endSeconds, startSeconds + 0.1),
        color: 'rgba(143,115,255,0.25)',
        drag: true,
        resize: true
      });

      if (!currentSelection) {
        onSelectionChange({ startMs: startSeconds * 1000, endMs: endSeconds * 1000 });
      }
    };

    const handleRegionUpdate = (region: Region) => {
      activeRegionRef.current = region;
      const selectionMs: SegmentSelection = {
        startMs: Math.max(region.start, 0) * 1000,
        endMs: Math.max(region.end, region.start) * 1000
      };
      onSelectionChange(selectionMs);
    };

    waveSurfer.on('ready', handleReady);
    waveSurfer.on('region-created', handleRegionUpdate);
    waveSurfer.on('region-updated', handleRegionUpdate);

    return () => {
      waveSurfer.unAll();
      waveSurfer.destroy();
      wavesurferRef.current = null;
      regionPluginRef.current = null;
      activeRegionRef.current = null;
    };
  }, [audioUrl, currentSelection, onReady, onSelectionChange]);

  useEffect(() => {
    if (!selection || !activeRegionRef.current) {
      return;
    }

    const region = activeRegionRef.current;
    const desiredStart = selection.startMs / 1000;
    const desiredEnd = selection.endMs / 1000;

    if (Math.abs(region.start - desiredStart) > 0.01 || Math.abs(region.end - desiredEnd) > 0.01) {
      region.update({ start: desiredStart, end: desiredEnd });
    }
  }, [selection]);

  if (loading) {
    return (
      <div className="rounded-xl border border-white/10 bg-black/30 p-6 text-sm text-white/60">
        Loading waveform...
      </div>
    );
  }

  if (!audioUrl) {
    return (
      <div className="rounded-xl border border-dashed border-white/10 bg-black/30 p-6 text-sm text-white/60">
        Paste a supported video URL to generate the waveform preview and select an audio segment.
      </div>
    );
  }

  const selectionMarkup = selection ? (
    <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-white/60">
      <span>
        Start: <span className="font-semibold text-white/80">{formatTimestamp(selection.startMs)}</span>
      </span>
      <span>
        End: <span className="font-semibold text-white/80">{formatTimestamp(selection.endMs)}</span>
      </span>
      <span>
        Length: <span className="font-semibold text-white/80">{formatTimestamp(selection.endMs - selection.startMs)}</span>
      </span>
    </div>
  ) : null;

  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-6">
      <div ref={containerRef} className="h-32 w-full" />
      {selectionMarkup}
    </div>
  );
}
