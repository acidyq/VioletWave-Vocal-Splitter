import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  SegmentChannels,
  SegmentManifest,
  SegmentManifestFile,
  SegmentOptionsState,
  SegmentRequestPayload,
  SegmentSampleRate,
  SegmentSelection,
  VideoInfo
} from '../components/types';
import { createAudioSegment, fetchAudioPreview, fetchVideoInfo } from '../utils/api';

const DEFAULT_SAMPLE_RATE: SegmentSampleRate = 48000;
const DEFAULT_CHANNELS: SegmentChannels = 2;

const DEFAULT_OPTIONS: SegmentOptionsState = {
  sampleRate: DEFAULT_SAMPLE_RATE,
  channels: DEFAULT_CHANNELS,
  normalize: true,
  fades: true,
  zeroCross: true
};

interface SegmentExporterState {
  videoInfo?: VideoInfo;
  audioObjectUrl?: string;
  waveformReady: boolean;
  waveformDurationMs?: number;
  selection?: SegmentSelection;
  options: SegmentOptionsState;
  manifest?: SegmentManifest;
  isLoadingInfo: boolean;
  isLoadingAudio: boolean;
  isExporting: boolean;
  error?: string | null;
}

export function useSegmentExporter() {
  const [state, setState] = useState<SegmentExporterState>({
    options: { ...DEFAULT_OPTIONS },
    isLoadingInfo: false,
    isLoadingAudio: false,
    isExporting: false,
    waveformReady: false,
    error: null
  });
  const audioUrlRef = useRef<string | undefined>();

  const reset = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
    }
    audioUrlRef.current = undefined;
    setState({
      options: { ...DEFAULT_OPTIONS },
      isLoadingInfo: false,
      isLoadingAudio: false,
      isExporting: false,
      waveformReady: false,
      error: null
    });
  }, []);

  useEffect(() => () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
    }
  }, []);

  const loadVideo = useCallback(async (url: string) => {
    setState((prev) => ({
      ...prev,
      isLoadingInfo: true,
      error: null,
      manifest: undefined
    }));

    try {
      const info = await fetchVideoInfo(url);
      setState((prev) => ({
        ...prev,
        videoInfo: info,
        isLoadingInfo: false,
        isLoadingAudio: true,
        waveformReady: false,
        selection: info.duration ? { startMs: 0, endMs: info.duration * 1000 } : undefined
      }));

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = undefined;
      }

      const audioBlob = await fetchAudioPreview(info.url);
      const objectUrl = URL.createObjectURL(audioBlob);
      audioUrlRef.current = objectUrl;

      setState((prev) => ({
        ...prev,
        audioObjectUrl: objectUrl,
        isLoadingAudio: false
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load video information';
      setState((prev) => ({
        ...prev,
        error: message,
        isLoadingInfo: false,
        isLoadingAudio: false,
        videoInfo: undefined,
        audioObjectUrl: undefined,
        waveformReady: false
      }));
    }
  }, []);

  const setSelection = useCallback((selection: SegmentSelection) => {
    setState((prev) => ({
      ...prev,
      selection,
      manifest: undefined
    }));
  }, []);

  const setOptions = useCallback((options: Partial<SegmentOptionsState>) => {
    setState((prev) => ({
      ...prev,
      options: { ...prev.options, ...options },
      manifest: undefined
    }));
  }, []);

  const markWaveformReady = useCallback((durationMs: number) => {
    setState((prev) => ({
      ...prev,
      waveformReady: true,
      waveformDurationMs: durationMs,
      selection: prev.selection ?? { startMs: 0, endMs: durationMs }
    }));
  }, []);

  const exportSegment = useCallback(async () => {
    if (!state.videoInfo || !state.selection) {
      return;
    }

    const payload: SegmentRequestPayload = {
      url: state.videoInfo.url,
      startMs: Math.round(state.selection.startMs),
      endMs: Math.round(state.selection.endMs),
      sampleRate: state.options.sampleRate,
      channels: state.options.channels,
      normalize: state.options.normalize,
      fades: state.options.fades,
      zeroCross: state.options.zeroCross
    };

    setState((prev) => ({
      ...prev,
      isExporting: true,
      manifest: undefined,
      error: null
    }));

    try {
      const manifest = await createAudioSegment(payload);
      setState((prev) => ({
        ...prev,
        manifest,
        isExporting: false
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to export segment';
      setState((prev) => ({
        ...prev,
        error: message,
        isExporting: false
      }));
    }
  }, [state.videoInfo, state.selection, state.options]);

  const activeFiles = useMemo((): SegmentManifestFile[] | undefined => state.manifest?.files, [state.manifest]);

  return {
    videoInfo: state.videoInfo,
    audioObjectUrl: state.audioObjectUrl,
    waveformReady: state.waveformReady,
    waveformDurationMs: state.waveformDurationMs,
    selection: state.selection,
    options: state.options,
    manifest: state.manifest,
    files: activeFiles,
    isLoadingInfo: state.isLoadingInfo,
    isLoadingAudio: state.isLoadingAudio,
    isExporting: state.isExporting,
    error: state.error,
    loadVideo,
    reset,
    setSelection,
    setOptions,
    markWaveformReady,
    exportSegment
  };
}
