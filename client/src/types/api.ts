export type JobStatus =
  | 'created'
  | 'uploading'
  | 'uploaded'
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed';

export interface JobMetadata {
  filename: string;
  mimeType: string;
  expectedBytes: number;
  durationSeconds?: number;
}

export interface JobOutput {
  format: 'wav' | 'flac' | 'mp3';
  karaokeSize: number;
  vocalSize: number;
  karaokeFilename: string;
  vocalFilename: string;
}

export interface ProcessingOptions {
  engine: 'demucs' | 'spleeter' | 'mdx';
  modelPreset: string;
  outputFormat: 'wav' | 'flac' | 'mp3';
  trimSilence: boolean;
}

export interface JobResponse {
  job: JobRecord;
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
  output?: JobOutput;
  options?: ProcessingOptions;
  error?: string;
}
