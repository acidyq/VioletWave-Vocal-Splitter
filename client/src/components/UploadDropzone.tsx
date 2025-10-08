import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import clsx from 'clsx';
import { UploadConfig } from '../utils/api';
import { formatBytes } from '../utils/format';

interface Props {
  disabled?: boolean;
  onFileSelected: (file: File) => void;
}

const ACCEPTED_TYPES = UploadConfig.SUPPORTED_TYPES.reduce<Record<string, string[]>>((acc, type) => {
  if (!acc[type]) {
    acc[type] = [];
  }
  return acc;
}, {});

export function UploadDropzone({ disabled, onFileSelected }: Props) {
  const handleDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (!acceptedFiles.length) {
        return;
      }
      onFileSelected(acceptedFiles[0]);
    },
    [onFileSelected]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop: handleDrop,
    multiple: false,
    maxSize: UploadConfig.MAX_DESKTOP_SIZE_BYTES,
    accept: ACCEPTED_TYPES,
    disabled
  });

  const rejection = fileRejections[0];
  const rejectionMessage = rejection
    ? rejection.errors.map((err) => err.message).join('\n')
    : undefined;

  return (
    <div
      {...getRootProps({
        className: clsx(
          'rounded-3xl border-2 border-dashed p-16 transition-all duration-200',
          'bg-panel/70 hover:bg-panel/90 text-center flex flex-col items-center gap-4',
          'shadow-floating',
          isDragActive ? 'border-accent shadow-accent/40' : 'border-white/10',
          disabled && 'opacity-60 cursor-not-allowed'
        )
      })}
    >
      <input {...getInputProps()} />
      <div className="flex items-center gap-4">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-accent/30 text-accent">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8">
            <path d="M12 16a1 1 0 0 0 1-1V8.41l1.3 1.3a1 1 0 0 0 1.4-1.42l-3-3a1 1 0 0 0-1.4 0l-3 3a1 1 0 0 0 1.4 1.42L11 8.4V15a1 1 0 0 0 1 1Z" />
            <path d="M18 9a1 1 0 0 0-1 1v5a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-5a1 1 0 0 0-2 0v5a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-5a1 1 0 0 0-1-1Z" />
          </svg>
        </span>
        <div className="text-left">
          <p className="text-lg font-semibold tracking-wide">
            {isDragActive ? 'Drop your audio anywhere' : 'Drop or browse a full-length track'}
          </p>
          <p className="text-sm text-white/60">
            Supports MP3, WAV, FLAC, M4A. Recommended chunk size {formatBytes(UploadConfig.CHUNK_SIZE)}.
          </p>
        </div>
      </div>
      <button
        type="button"
        className="rounded-full border border-white/10 bg-accent/40 px-6 py-2 text-sm font-medium text-accent hover:bg-accent/60"
      >
        Browse Files
      </button>
      <p className="mt-4 text-xs text-danger/80 max-w-xl">
        {rejectionMessage}
      </p>
    </div>
  );
}
