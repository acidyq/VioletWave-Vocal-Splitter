export type JobStatus =
  | 'created'
  | 'uploading'
  | 'uploaded'
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed';

export type AudioFormat = 'wav' | 'flac' | 'mp3';

export interface JobMetadata {
  filename: string;
  mimeType: string;
  expectedBytes: number;
  durationSeconds?: number;
}

export interface ProcessingOptions {
  engine: 'demucs' | 'spleeter' | 'mdx';
  modelPreset: string;
  outputFormat: AudioFormat;
  trimSilence: boolean;
}

export interface JobOutput {
  format: AudioFormat;
  karaokeSize: number;
  vocalSize: number;
  karaokeFilename: string;
  vocalFilename: string;
}

export interface JobRecord {
  id: string;
  status: JobStatus;
  createdAt: number;
  updatedAt: number;
  metadata: JobMetadata;
  bytesReceived: number;
  chunkCount: number;
  progress?: number;
  options?: ProcessingOptions;
  output?: JobOutput;
  error?: string;
}

