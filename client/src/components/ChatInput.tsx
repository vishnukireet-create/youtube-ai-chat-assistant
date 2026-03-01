import { useState, useCallback, useRef } from 'react';
import type { YouTubeVideo } from '../types';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

interface ChatInputProps {
  onSend: (content: string, attachedJson?: YouTubeVideo[] | null) => void;
  onJsonDropped: (data: YouTubeVideo[]) => void;
  onAnchorImage?: (dataUrl: string | null) => void;
  jsonContext: YouTubeVideo[] | null;
  anchorImage: string | null;
}

export default function ChatInput({ onSend, onJsonDropped, onAnchorImage, jsonContext, anchorImage }: ChatInputProps) {
  const [input, setInput] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const parseJsonFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const raw = reader.result as string;
          const parsed = JSON.parse(raw);
          const arr = Array.isArray(parsed) ? parsed : parsed.videos ?? parsed.data ?? [parsed];
          if (!Array.isArray(arr) || arr.length === 0) {
            setError('JSON must be an array of video objects or an object with a "videos" or "data" array.');
            return;
          }
          setError('');
          onJsonDropped(arr as YouTubeVideo[]);
          setInput((prev) => (prev ? prev : `I've loaded ${arr.length} videos. You can ask me to plot metrics, play videos, or compute stats.`));
        } catch {
          setError('Invalid JSON file.');
        }
      };
      reader.readAsText(file);
    },
    [onJsonDropped]
  );

  const parseImageFile = useCallback(
    (file: File) => {
      if (!IMAGE_TYPES.includes(file.type)) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        onAnchorImage?.(dataUrl);
        setError('');
      };
      reader.readAsDataURL(file);
    },
    [onAnchorImage]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (!file) return;
      if (file.name.endsWith('.json')) {
        parseJsonFile(file);
      } else if (IMAGE_TYPES.includes(file.type)) {
        parseImageFile(file);
      } else {
        setError('Drop a JSON file (YouTube data) or an image (anchor for image generation).');
      }
    },
    [parseJsonFile, parseImageFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        if (file.name.endsWith('.json')) parseJsonFile(file);
        else if (IMAGE_TYPES.includes(file.type)) parseImageFile(file);
        else setError('Choose a JSON file or an image.');
      }
      e.target.value = '';
    },
    [parseJsonFile, parseImageFile]
  );

  const handleImageSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && IMAGE_TYPES.includes(file.type)) parseImageFile(file);
      e.target.value = '';
    },
    [parseImageFile]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const text = input.trim();
      if (!text) return;
      onSend(text);
      setInput('');
      setError('');
    },
    [input, onSend]
  );

  return (
    <div
      style={{
        borderTop: '1px solid #333',
        padding: 16,
        background: '#1a1a1a',
      }}
    >
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{
          border: `2px dashed ${dragOver ? '#c00' : '#444'}`,
          borderRadius: 8,
          padding: 12,
          marginBottom: 12,
          textAlign: 'center',
          color: '#888',
          fontSize: 14,
        }}
      >
        Drag and drop a <strong>YouTube JSON file</strong> or an <strong>image</strong> (anchor for generate image). Or{' '}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          style={{
            background: 'none',
            border: 'none',
            color: '#c00',
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          choose JSON
        </button>
        {' / '}
        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          style={{
            background: 'none',
            border: 'none',
            color: '#c00',
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          choose image
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <input
          ref={imageInputRef}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          onChange={handleImageSelect}
          style={{ display: 'none' }}
        />
        {jsonContext && (
          <span style={{ display: 'block', marginTop: 4, color: '#6b6' }}>
            Loaded {jsonContext.length} videos
          </span>
        )}
        {anchorImage && (
          <span style={{ display: 'block', marginTop: 4 }}>
            Anchor image for generateImage:{' '}
            <img src={anchorImage} alt="Anchor" style={{ height: 36, verticalAlign: 'middle', borderRadius: 4 }} />
            <button
              type="button"
              onClick={() => onAnchorImage?.(null)}
              style={{ marginLeft: 8, fontSize: 12, background: '#333', border: 'none', color: '#ccc', cursor: 'pointer', padding: '2px 8px', borderRadius: 4 }}
            >
              Clear
            </button>
          </span>
        )}
      </div>
      {error && <p style={{ color: '#e74c3c', fontSize: 14, marginBottom: 8 }}>{error}</p>}
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          style={{
            flex: 1,
            padding: 12,
            background: '#222',
            border: '1px solid #444',
            borderRadius: 8,
            color: '#fff',
            fontSize: 16,
          }}
        />
        <button
          type="submit"
          style={{
            padding: '12px 24px',
            background: '#c00',
            border: 'none',
            borderRadius: 8,
            color: '#fff',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Send
        </button>
      </form>
    </div>
  );
}
