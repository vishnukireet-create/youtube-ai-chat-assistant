import type { YouTubeVideo } from '../../types';

interface PlayVideoProps {
  payload: { selection: string; data: YouTubeVideo[] };
}

function getUrl(v: YouTubeVideo): string {
  const url = v.videoUrl ?? v.video_url;
  if (url) return url;
  const id = v.videoId ?? v.video_id;
  return id ? `https://www.youtube.com/watch?v=${id}` : '';
}

function getThumbnail(v: YouTubeVideo): string {
  const id = v.videoId ?? v.video_id;
  return id ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : '';
}

function selectVideo(selection: string, data: YouTubeVideo[]): YouTubeVideo | null {
  if (!data.length) return null;
  const lower = selection.toLowerCase().trim();
  if (lower === 'first video' || lower === 'first') return data[0];
  if (lower === 'most viewed') {
    return data.reduce((best, v) =>
      (v.view_count ?? 0) > (best.view_count ?? 0) ? v : best
    );
  }
  const byTitle = data.find(
    (v) => v.title && String(v.title).toLowerCase().includes(lower)
  );
  if (byTitle) return byTitle;
  const ordMatch = lower.match(/(\d+)(?:st|nd|rd|th)?\s*video/);
  if (ordMatch) {
    const idx = parseInt(ordMatch[1], 10) - 1;
    if (idx >= 0 && idx < data.length) return data[idx];
  }
  return data[0];
}

export default function PlayVideo({ payload }: PlayVideoProps) {
  const { selection, data } = payload;
  const video = selectVideo(selection, data);
  if (!video) return <div style={{ color: '#888' }}>No video found.</div>;

  const url = getUrl(video);
  const thumb = getThumbnail(video);
  const title = video.title || 'Video';

  return (
    <div
      style={{
        border: '1px solid #333',
        borderRadius: 8,
        overflow: 'hidden',
        background: '#252525',
        maxWidth: 360,
      }}
    >
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
      >
        <div style={{ aspectRatio: '16/9', background: '#111' }}>
          <img
            src={thumb}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
        <div style={{ padding: 12, fontWeight: 600 }}>{title}</div>
      </a>
    </div>
  );
}
