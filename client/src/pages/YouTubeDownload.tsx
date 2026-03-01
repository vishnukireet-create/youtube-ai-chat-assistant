import { useState, useCallback } from 'react';

const DEFAULT_CHANNEL = 'https://www.youtube.com/@veritasium';
const MIN_VIDEOS = 1;
const MAX_VIDEOS = 100;
const DEFAULT_MAX = 10;

export default function YouTubeDownload() {
  const [channelUrl, setChannelUrl] = useState(DEFAULT_CHANNEL);
  const [maxVideos, setMaxVideos] = useState(DEFAULT_MAX);
  const [progress, setProgress] = useState<{ current: number; total: number; currentId?: string } | null>(null);
  const [result, setResult] = useState<unknown[] | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleDownload = useCallback(async () => {
    setError('');
    setResult(null);
    const max = Math.min(Math.max(Number(maxVideos) || DEFAULT_MAX, MIN_VIDEOS), MAX_VIDEOS);
    setProgress({ current: 0, total: max });
    try {
      const res = await fetch('/api/youtube/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelUrl, maxVideos: max }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Download failed');
      }
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let lastData: unknown[] = [];
      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const parsed = JSON.parse(line);
            if (parsed.done && parsed.data) {
              lastData = parsed.data;
              setProgress((p) => (p ? { ...p, current: p.total } : null));
              break;
            }
            if (typeof parsed.progress === 'number') {
              setProgress({ current: parsed.progress, total: parsed.total, currentId: parsed.current });
            }
          } catch {
            // ignore non-JSON lines
          }
        }
      }
      setProgress(null);
      setResult(lastData);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Download failed');
      setProgress(null);
    }
  }, [channelUrl, maxVideos]);

  const handleDownloadJson = useCallback(() => {
    if (!result || result.length === 0) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'youtube_channel_data.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [result]);

  const handleSaveToPublic = useCallback(async () => {
    if (!result || result.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch('/api/youtube/save-json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: 'veritasium_data.json', data: result }),
      });
      if (!res.ok) throw new Error('Failed to save');
      const { path: savedPath } = await res.json();
      setError('');
      alert(`Saved to ${savedPath}`);
    } catch {
      setError('Failed to save to public folder');
    } finally {
      setSaving(false);
    }
  }, [result]);

  const progressPercent = progress
    ? (progress.total ? (progress.current / progress.total) * 100 : 0)
    : 0;

  return (
    <div style={{ padding: 24, maxWidth: 640 }}>
      <h1 style={{ marginTop: 0 }}>YouTube Channel Download</h1>
      <p style={{ color: '#888', marginBottom: 24 }}>
        Enter a channel URL and how many videos to fetch. Metadata and transcripts will be saved as JSON.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ display: 'block', marginBottom: 6, color: '#aaa' }}>Channel URL</label>
          <input
            type="url"
            value={channelUrl}
            onChange={(e) => setChannelUrl(e.target.value)}
            placeholder="https://www.youtube.com/@channel"
            style={{
              width: '100%',
              padding: 12,
              background: '#222',
              border: '1px solid #444',
              borderRadius: 8,
              color: '#fff',
            }}
          />
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 6, color: '#aaa' }}>
            Max videos (default {DEFAULT_MAX}, max {MAX_VIDEOS})
          </label>
          <input
            type="number"
            min={MIN_VIDEOS}
            max={MAX_VIDEOS}
            value={maxVideos}
            onChange={(e) => setMaxVideos(Number(e.target.value) || DEFAULT_MAX)}
            style={{
              width: '100%',
              padding: 12,
              background: '#222',
              border: '1px solid #444',
              borderRadius: 8,
              color: '#fff',
            }}
          />
        </div>
        {error && <p style={{ color: '#e74c3c' }}>{error}</p>}
        {progress !== null && (
          <div>
            <div
              style={{
                height: 24,
                background: '#222',
                borderRadius: 8,
                overflow: 'hidden',
                marginBottom: 8,
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${progressPercent}%`,
                  background: '#c00',
                  transition: 'width 0.2s',
                }}
              />
            </div>
            <div style={{ fontSize: 14, color: '#888' }}>
              {progress.current} / {progress.total}
              {progress.currentId && ` — ${progress.currentId}`}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleDownload}
            disabled={progress !== null}
            style={{
              padding: '12px 24px',
              background: '#c00',
              border: 'none',
              borderRadius: 8,
              color: '#fff',
              fontWeight: 600,
              cursor: progress ? 'not-allowed' : 'pointer',
            }}
          >
            Download Channel Data
          </button>
          {result && result.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleDownloadJson}
                style={{
                  padding: '12px 24px',
                  background: '#333',
                  border: '1px solid #555',
                  borderRadius: 8,
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                Download JSON file
              </button>
              <button
                type="button"
                onClick={handleSaveToPublic}
                disabled={saving}
                style={{
                  padding: '12px 24px',
                  background: '#333',
                  border: '1px solid #555',
                  borderRadius: 8,
                  color: '#fff',
                  cursor: saving ? 'not-allowed' : 'pointer',
                }}
              >
                {saving ? 'Saving...' : 'Save to public (veritasium_data.json)'}
              </button>
            </>
          )}
        </div>
      </div>
      {result && result.length > 0 && (
        <div style={{ marginTop: 24, color: '#888', fontSize: 14 }}>
          Fetched {result.length} videos. You can download the JSON or save it to the public folder.
        </div>
      )}
    </div>
  );
}
