import { JobRecord, JobResponse, ProcessingOptions } from '../types/api';
import type { SegmentManifest, SegmentRequestPayload, VideoInfo } from '../components/types';

const BASE_URL = '/api';
const CHUNK_SIZE = 16 * 1024 * 1024; // 16 MB chunks strike a balance for large uploads

type ProgressCallback = (uploadedBytes: number, totalBytes: number, job: JobRecord) => void;

type CreateJobPayload = {
  filename: string;
  mimeType: string;
  filesize: number;
};

export async function createJob(payload: CreateJobPayload): Promise<JobRecord> {
  const response = await fetch(`${BASE_URL}/jobs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error('Failed to create job');
  }
  const body = (await response.json()) as JobResponse;
  return body.job;
}

export async function uploadInChunks(
  jobId: string,
  file: File,
  onProgress: ProgressCallback
): Promise<JobRecord> {
  let offset = 0;
  let chunkIndex = 0;
  let lastJob: JobRecord | undefined;

  while (offset < file.size) {
    const nextOffset = Math.min(offset + CHUNK_SIZE, file.size);
    const chunk = file.slice(offset, nextOffset);
    const response = await fetch(`${BASE_URL}/jobs/${jobId}/chunk`, {
      method: 'PUT',
      headers: {
        'x-chunk-index': `${chunkIndex}`,
        'Content-Type': 'application/octet-stream'
      },
      body: chunk
    });
    if (!response.ok) {
      throw new Error(`Failed to upload chunk ${chunkIndex}`);
    }
    const body = (await response.json()) as JobResponse;
    lastJob = body.job;

    offset = nextOffset;
    chunkIndex += 1;
    onProgress(offset, file.size, body.job);
  }

  if (!lastJob) {
    throw new Error('Upload did not complete');
  }
  return lastJob;
}

export async function finalizeUpload(jobId: string, durationSeconds?: number): Promise<JobRecord> {
  const response = await fetch(`${BASE_URL}/jobs/${jobId}/finalize`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ durationSeconds })
  });
  if (!response.ok) {
    throw new Error('Failed to finalize upload');
  }
  const body = (await response.json()) as JobResponse;
  return body.job;
}

export async function triggerProcessing(jobId: string, options: ProcessingOptions): Promise<JobRecord> {
  const response = await fetch(`${BASE_URL}/jobs/${jobId}/process`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(options)
  });
  if (!response.ok) {
    throw new Error('Failed to start processing');
  }
  const body = (await response.json()) as JobResponse;
  return body.job;
}

export async function fetchJob(jobId: string): Promise<JobRecord> {
  const response = await fetch(`${BASE_URL}/jobs/${jobId}`);
  if (!response.ok) {
    throw new Error('Job not found');
  }
  const body = (await response.json()) as JobResponse;
  return body.job;
}

export function getDownloadUrl(jobId: string, variant: 'vocals' | 'karaoke'): string {
  const base = `${BASE_URL}/jobs/${jobId}/download/${variant}`;
  return base;
}

export async function discardJob(jobId: string): Promise<void> {
  await fetch(`${BASE_URL}/jobs/${jobId}`, {
    method: 'DELETE'
  });
}

export const UploadConfig = {
  CHUNK_SIZE,
  SUPPORTED_TYPES: ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/flac', 'audio/mp4', 'audio/x-m4a', 'audio/aac'],
  MAX_DESKTOP_SIZE_BYTES: 20 * 1024 * 1024 * 1024 // 20 GB soft guidance – actual limit driven by browser memory
} as const;

export async function fetchVideoInfo(url: string): Promise<VideoInfo> {
  const response = await fetch(`${BASE_URL}/video/video-info`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ url })
  });

  if (!response.ok) {
    const errorData = (await response.json().catch(() => undefined)) as { error?: string } | undefined;
    throw new Error(errorData?.error ?? 'Failed to fetch video information');
  }

  const info = (await response.json()) as VideoInfo;
  return info;
}

export async function createAudioSegment(payload: SegmentRequestPayload): Promise<SegmentManifest> {
  const response = await fetch(`${BASE_URL}/audio/segments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = (await response.json().catch(() => undefined)) as { error?: string } | undefined;
    throw new Error(errorData?.error ?? 'Segment export failed');
  }

  const manifest = (await response.json()) as SegmentManifest;
  return manifest;
}

export async function fetchAudioPreview(sourceUrl: string, format: 'mp3' | 'wav' | 'ogg' = 'mp3'): Promise<Blob> {
  const params = new URLSearchParams({
    source: sourceUrl,
    format
  });

  const response = await fetch(`${BASE_URL}/video/audio-download?${params.toString()}`);

  if (!response.ok) {
    const errorData = (await response.json().catch(() => undefined)) as { error?: string } | undefined;
    throw new Error(errorData?.error ?? 'Failed to retrieve audio preview');
  }

  return response.blob();
}
