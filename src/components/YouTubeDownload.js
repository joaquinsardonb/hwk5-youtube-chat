import { useState } from 'react';
import './YouTubeDownload.css';

const API = process.env.REACT_APP_API_URL || '';

export default function YouTubeDownload() {
  const [channelUrl, setChannelUrl] = useState('https://www.youtube.com/@veritasium');
  const [maxVideos, setMaxVideos] = useState(10);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleDownload = async () => {
    setError('');
    setResult(null);
    setProgress(10);
    setLoading(true);
    try {
      setProgress(30);
      const res = await fetch(`${API}/api/youtube/channel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelUrl: channelUrl.trim(), maxVideos: Math.min(100, Math.max(1, maxVideos)) }),
      });
      setProgress(90);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || res.statusText);
      setProgress(100);
      setResult(data);
    } catch (err) {
      setError(err.message || 'Download failed');
      setProgress(0);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadJson = () => {
    if (!result?.videos) return;
    const blob = new Blob([JSON.stringify({ channelId: result.channelId, videos: result.videos }, null, 2)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `youtube_channel_${result.channelId || 'data'}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="youtube-download">
      <div className="youtube-download-card">
        <h2>YouTube Channel Download</h2>
        <p className="youtube-download-desc">
          Enter a YouTube channel URL to download video metadata (title, description, duration, views, likes, comments, URL).
          Data is saved as JSON you can use in the Chat tab.
        </p>
        <div className="youtube-download-form">
          <input
            type="url"
            placeholder="https://www.youtube.com/@veritasium"
            value={channelUrl}
            onChange={(e) => setChannelUrl(e.target.value)}
            disabled={loading}
          />
          <label className="youtube-max-label">
            Max videos:
            <input
              type="number"
              min={1}
              max={100}
              value={maxVideos}
              onChange={(e) => setMaxVideos(Number(e.target.value) || 10)}
              disabled={loading}
            />
          </label>
          <button type="button" onClick={handleDownload} disabled={loading}>
            {loading ? 'Downloading…' : 'Download Channel Data'}
          </button>
        </div>
        {loading && (
          <div className="youtube-progress-wrap">
            <div className="youtube-progress-bar" style={{ width: `${progress}%` }} />
          </div>
        )}
        {error && <p className="youtube-error">{error}</p>}
        {result && (
          <div className="youtube-result">
            <p>Downloaded {result.videos?.length || 0} videos.</p>
            <button type="button" onClick={handleDownloadJson}>
              Download JSON file
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
