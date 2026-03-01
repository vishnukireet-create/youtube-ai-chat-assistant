import { useState, useRef } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { YouTubeVideo } from '../../types';

interface PlotMetricVsTimeProps {
  payload: { metric: string; timeField: string; data: YouTubeVideo[] };
}

function parseDate(v: YouTubeVideo, timeField: string): number {
  const raw = v[timeField] ?? v.publishedAt ?? v.published_at ?? '';
  if (typeof raw === 'number') return raw;
  const d = new Date(String(raw));
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

export default function PlotMetricVsTime({ payload }: PlotMetricVsTimeProps) {
  const [expanded, setExpanded] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);
  const { metric, timeField = 'publishedAt', data } = payload;

  const points = data
    .map((v) => ({
      time: parseDate(v, timeField),
      value: Number(v[metric as keyof YouTubeVideo]) ?? 0,
      label: new Date(parseDate(v, timeField)).toLocaleDateString(),
    }))
    .filter((p) => p.time > 0)
    .sort((a, b) => a.time - b.time);

  const handleDownload = () => {
    const canvas = chartRef.current?.querySelector('canvas');
    if (canvas) {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `plot_${metric}_vs_time.png`;
      a.click();
    } else {
      const svg = chartRef.current?.querySelector('svg');
      if (svg) {
        const svgData = new XMLSerializer().serializeToString(svg);
        const blob = new Blob([svgData], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `plot_${metric}_vs_time.svg`;
        a.click();
        URL.revokeObjectURL(url);
      }
    }
  };

  return (
    <div
      ref={chartRef}
      style={{
        border: '1px solid #333',
        borderRadius: 8,
        padding: 16,
        background: '#252525',
        width: expanded ? '100%' : 'min(100%, 500px)',
        minHeight: 280,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: 14, color: '#aaa' }}>{metric} vs time</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            style={{
              padding: '4px 10px',
              background: '#333',
              border: '1px solid #555',
              color: '#fff',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            {expanded ? 'Collapse' : 'Expand'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            style={{
              padding: '4px 10px',
              background: '#333',
              border: '1px solid #555',
              color: '#fff',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            Download
          </button>
        </div>
      </div>
      <div style={{ width: '100%', height: expanded ? 400 : 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#444" />
            <XAxis dataKey="label" stroke="#888" fontSize={12} />
            <YAxis stroke="#888" fontSize={12} />
            <Tooltip
              contentStyle={{ background: '#1a1a1a', border: '1px solid #444' }}
              labelStyle={{ color: '#ccc' }}
            />
            <Line type="monotone" dataKey="value" stroke="#c00" strokeWidth={2} dot={{ fill: '#c00' }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
