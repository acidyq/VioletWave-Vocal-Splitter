import { VideoInfo } from './types';

interface VideoInfoDisplayProps {
  videoInfo: VideoInfo;
  onProcessVideo: () => void;
  onCancel: () => void;
  isProcessing?: boolean;
}

export function VideoInfoDisplay({ videoInfo, onProcessVideo, onCancel, isProcessing }: VideoInfoDisplayProps) {
  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'Unknown';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatViews = (views: number | null) => {
    if (!views) return 'Unknown';
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M`;
    }
    if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K`;
    }
    return views.toString();
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Unknown';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch {
      return dateString;
    }
  };

  return (
    <div className="space-y-6">
      {/* Video Info Card */}
      <div className="rounded-2xl border border-white/10 bg-black/40 p-6">
        <div className="flex gap-4">
          {videoInfo.thumbnail && (
            <img
              src={videoInfo.thumbnail}
              alt={videoInfo.title}
              className="w-24 h-24 rounded-lg object-cover flex-shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-white line-clamp-2 mb-2">
              {videoInfo.title}
            </h3>
            <div className="flex flex-wrap gap-4 text-sm text-white/60">
              {videoInfo.uploader && (
                <span>By {videoInfo.uploader}</span>
              )}
              {videoInfo.duration && (
                <span>{formatDuration(videoInfo.duration)}</span>
              )}
              {videoInfo.view_count && (
                <span>{formatViews(videoInfo.view_count)} views</span>
              )}
              {videoInfo.upload_date && (
                <span>{formatDate(videoInfo.upload_date)}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Info Message */}
      <div className="rounded-lg border border-accent/40 bg-accent/10 p-4">
        <p className="text-sm text-accent/90">
          We'll extract the audio from this video and process it for vocal removal.
          The separated stems will be available for download once processing is complete.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isProcessing}
          className="flex-1 px-4 py-3 border border-white/10 bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium text-white transition-colors focus:outline-none focus:ring-2 focus:ring-white/20"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onProcessVideo}
          disabled={isProcessing}
          className="flex-1 px-4 py-3 bg-accent hover:bg-accent/90 disabled:bg-white/10 disabled:cursor-not-allowed rounded-lg font-medium text-black transition-colors focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-black"
        >
          {isProcessing ? 'Processing...' : 'Process Video'}
        </button>
      </div>
    </div>
  );
}
