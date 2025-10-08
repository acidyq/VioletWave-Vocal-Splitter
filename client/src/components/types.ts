export interface VideoFormat {
  format_id: string;
  ext: string;
  quality: string;
  filesize: number | null;
  url: string;
  vcodec: string;
  acodec: string;
  fps: number | null;
  format_note: string;
}

export interface AudioFormat {
  format_id: string;
  ext: string;
  label: string;
  abr: number | null;
  format_note: string;
  url: string;
  dynamic: boolean;
}

export interface VideoInfo {
  url: string; // Add the original URL
  title: string | null;
  thumbnail: string | null;
  duration: number | null;
  uploader: string | null;
  view_count: number | null;
  upload_date: string | null;
  videoFormats: VideoFormat[];
  audioFormats: AudioFormat[];
}

export type SegmentSampleRate = 44100 | 48000;
export type SegmentChannels = 1 | 2;

export interface SegmentRequestPayload {
  url: string;
  startMs: number;
  endMs: number;
  sampleRate: SegmentSampleRate;
  channels: SegmentChannels;
  normalize: boolean;
  fades: boolean;
  zeroCross: boolean;
}

export interface SegmentManifestFile {
  format: 'wav' | 'ogg' | 'mp3';
  href: string;
  previewHref: string;
  sizeBytes: number;
  filename: string;
}

export interface SegmentManifest {
  id: string;
  sourceUrl: string;
  durationMs: number;
  createdAt: string;
  parameters: Omit<SegmentRequestPayload, 'url'>;
  files: SegmentManifestFile[];
}

export interface SegmentOptionsState {
  sampleRate: SegmentSampleRate;
  channels: SegmentChannels;
  normalize: boolean;
  fades: boolean;
  zeroCross: boolean;
}

export interface SegmentSelection {
  startMs: number;
  endMs: number;
}
