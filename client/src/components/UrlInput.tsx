import { useState } from 'react';
import { VideoInfo } from './types';

interface UrlInputProps {
  onVideoSelected: (videoInfo: VideoInfo) => void;
  disabled?: boolean;
}

export function UrlInput({ onVideoSelected, disabled }: UrlInputProps) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || isLoading || disabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/video/video-info', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: url.trim() }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch video information');
      }

      const videoInfo: VideoInfo = await response.json();
      onVideoSelected(videoInfo);
      setUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="video-url" className="block text-sm font-medium text-white/80 mb-2">
            Video URL
          </label>
          <input
            id="video-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://youtube.com/watch?v=... or https://youtu.be/..."
            className="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isLoading || disabled}
            required
          />
          <p className="mt-1 text-xs text-white/50">
            Supported: YouTube, TikTok, Instagram, Facebook, Vimeo, Twitter/X, Dailymotion, Twitch
          </p>
        </div>

        <button
          type="submit"
          disabled={!url.trim() || isLoading || disabled}
          className="w-full px-6 py-3 bg-accent hover:bg-accent/90 disabled:bg-white/10 disabled:cursor-not-allowed rounded-lg font-medium text-black transition-colors focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-black"
        >
          {isLoading ? 'Getting video info...' : 'Get Video Info'}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-danger/40 bg-danger/20 p-4">
          <p className="text-sm text-danger">{error}</p>
        </div>
      )}
    </div>
  );
}
