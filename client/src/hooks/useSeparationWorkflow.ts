import { useCallback, useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { extractAudioDuration } from '../utils/audio';
import { JobRecord, ProcessingOptions } from '../types/api';
import {
  createJob,
  discardJob,
  fetchJob,
  finalizeUpload,
  triggerProcessing,
  uploadInChunks
} from '../utils/api';

const DEFAULT_OPTIONS: ProcessingOptions = {
  engine: 'demucs',
  modelPreset: 'htdemucs',
  outputFormat: 'flac',
  trimSilence: false
};

type WorkflowState = {
  job?: JobRecord;
  jobId?: string;
  file?: File;
  isUploading: boolean;
  isProcessing: boolean;
  uploadProgress: number;
  error?: string | null;
  options: ProcessingOptions;
};

const createInitialState = (): WorkflowState => ({
  job: undefined,
  jobId: undefined,
  file: undefined,
  isUploading: false,
  isProcessing: false,
  uploadProgress: 0,
  error: null,
  options: { ...DEFAULT_OPTIONS }
});

export function useSeparationWorkflow() {
  const [state, setState] = useState<WorkflowState>(createInitialState);

  const shouldPoll = state.job?.status === 'queued' || state.job?.status === 'processing';

  const { data: remoteJob, mutate } = useSWR(state.jobId ? ['job', state.jobId] : null, () => fetchJob(state.jobId!), {
    refreshInterval: shouldPoll ? 1500 : 0,
    revalidateOnFocus: false
  });

  const job: JobRecord | undefined = remoteJob ?? state.job;

  useEffect(() => {
    if (!job) {
      return;
    }
    if (job.status === 'completed' || job.status === 'failed') {
      setState((prev) => ({ ...prev, isProcessing: false }));
    }
  }, [job?.status]);

  const updateState = useCallback((partial: Partial<WorkflowState>) => {
    setState((prev) => ({
      ...prev,
      ...partial,
      job: partial.job ?? prev.job,
      options: partial.options ?? prev.options
    }));
  }, []);

  const beginUpload = useCallback(
    async (file: File) => {
      updateState({
        file,
        isUploading: true,
        uploadProgress: 0,
        error: null,
        options: { ...DEFAULT_OPTIONS }
      });

      const durationPromise = extractAudioDuration(file).catch(() => undefined);

      try {
        const created = await createJob({
          filename: file.name,
          filesize: file.size,
          mimeType: file.type
        });
        updateState({ job: created, jobId: created.id });

        await uploadInChunks(created.id, file, (uploaded, total, serverJob) => {
          updateState({
            uploadProgress: total ? uploaded / total : 0,
            job: {
              ...serverJob,
              progress: total ? uploaded / total : serverJob.progress
            }
          });
        });

        const durationSeconds = await durationPromise;
        const finalized = await finalizeUpload(created.id, durationSeconds);
        updateState({ job: finalized, isUploading: false, uploadProgress: 1 });
        await mutate(finalized, { revalidate: true });
      } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'Upload failed';
        updateState({ error: message, isUploading: false });
      }
    },
    [mutate, updateState]
  );

  const startProcessing = useCallback(
    async (options?: Partial<ProcessingOptions>) => {
      if (!state.jobId || !job) {
        return;
      }
      const mergedOptions = {
        ...state.options,
        ...options
      } satisfies ProcessingOptions;

      updateState({ isProcessing: true, options: mergedOptions, error: null });
      try {
        const started = await triggerProcessing(state.jobId, mergedOptions);
        updateState({ job: started });
        await mutate(started, { revalidate: true });
      } catch (error) {
        console.error(error);
        updateState({
          error: error instanceof Error ? error.message : 'Processing failed',
          isProcessing: false
        });
      }
    },
    [job, mutate, state.jobId, state.options, updateState]
  );

  const reset = useCallback(async () => {
    if (state.jobId) {
      try {
        await discardJob(state.jobId);
      } catch (error) {
        console.warn('Failed to discard job', error);
      }
    }
    setState(createInitialState());
  }, [state.jobId]);

  const setOptions = useCallback(
    (options: Partial<ProcessingOptions>) => {
      updateState({ options: { ...state.options, ...options } });
    },
    [state.options, updateState]
  );

  const isReadyToProcess = useMemo(() => job?.status === 'uploaded', [job?.status]);
  const hasResults = job?.status === 'completed' && job.output;

  return {
    job,
    file: state.file,
    uploadProgress: state.uploadProgress,
    isUploading: state.isUploading,
    isProcessing: state.isProcessing,
    isReadyToProcess,
    hasResults,
    options: state.options,
    error: state.error,
    beginUpload,
    startProcessing,
    reset,
    setOptions
  };
}
