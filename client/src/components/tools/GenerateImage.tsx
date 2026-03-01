import { useState, useCallback } from 'react';

interface GenerateImageProps {
  payload: { prompt: string; anchorImage?: string | null };
}

export default function GenerateImage({ payload }: GenerateImageProps) {
  const [lightbox, setLightbox] = useState(false);
  const [lightboxAnchor, setLightboxAnchor] = useState(false);
  const prompt = payload.prompt || 'YouTube analysis visualization';
  const anchorImage = payload.anchorImage || null;
  const imageUrl = `https://placehold.co/400x300/1a1a1a/ccc?text=${encodeURIComponent(prompt.slice(0, 30))}`;

  const handleDownload = useCallback(() => {
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = 'generated-image.png';
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  }, [imageUrl]);

  return (
    <div style={{ marginTop: 8 }}>
      {anchorImage && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Reference (anchor) image</div>
          <button
            type="button"
            onClick={() => setLightboxAnchor(true)}
            style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', borderRadius: 8, overflow: 'hidden' }}
          >
            <img
              src={anchorImage}
              alt="Anchor reference"
              style={{ maxWidth: 200, maxHeight: 150, display: 'block', borderRadius: 8, border: '1px solid #444' }}
            />
          </button>
          {lightboxAnchor && (
            <div
              role="dialog"
              aria-modal="true"
              onClick={() => setLightboxAnchor(false)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 9999,
                cursor: 'pointer',
              }}
            >
              <img
                src={anchorImage}
                alt="Anchor reference"
                onClick={(e) => e.stopPropagation()}
                style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain' }}
              />
            </div>
          )}
        </div>
      )}
      <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Generated image</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
        <button
          type="button"
          onClick={() => setLightbox(true)}
          style={{
            padding: 0,
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          <img
            src={imageUrl}
            alt={prompt}
            style={{ maxWidth: 400, maxHeight: 300, display: 'block', borderRadius: 8 }}
          />
        </button>
        <button
          type="button"
          onClick={handleDownload}
          style={{
            padding: '6px 12px',
            background: '#333',
            border: '1px solid #555',
            color: '#fff',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 14,
          }}
        >
          Download
        </button>
      </div>
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            cursor: 'pointer',
          }}
        >
          <img
            src={imageUrl}
            alt={prompt}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain' }}
          />
        </div>
      )}
    </div>
  );
}
